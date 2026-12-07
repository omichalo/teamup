export const runtime = "nodejs";

import { after } from "next/server";
import { AUDIT_ACTIONS, logAuditAction } from "@/lib/auth/audit-logger";
import { validateOrigin } from "@/lib/auth/csrf-utils";
import { checkRateLimit } from "@/lib/auth/rate-limit";
import { jsonNoStore } from "@/lib/http/cache-headers";
import {
  invalidOriginResponse,
  requireExpenseSubmitter,
} from "@/lib/expenses/api-auth";
import { expenseClaimJson, expenseClaimNotFoundResponse } from "@/lib/expenses/claim-http";
import {
  notifyManagersOfExpenseSubmit,
  notifySubmitterOfExpenseSubmit,
} from "@/lib/expenses/dispatch-expense-notifications";
import { expenseSubmitSchema } from "@/lib/expenses/schema";
import { canTransitionExpenseStatus } from "@/lib/expenses/status";
import {
  ExpenseTransitionConflictError,
  getExpenseClaim,
  transitionExpenseClaim,
} from "@/lib/expenses/store";

type RouteContext = { params: Promise<{ id: string }> };

export async function POST(req: Request, context: RouteContext) {
  if (!validateOrigin(req)) {
    return invalidOriginResponse();
  }

  const auth = await requireExpenseSubmitter();
  if (!auth.ok) {
    return auth.response;
  }

  const rate = checkRateLimit(
    `expense-submit:${auth.session.uid}`,
    10,
    60 * 60 * 1000
  );
  if (!rate.allowed) {
    return jsonNoStore(
      { error: "Trop de soumissions. Réessayez plus tard." },
      { status: 429 }
    );
  }

  const { id } = await context.params;
  const claim = await getExpenseClaim(auth.session.db, id);
  if (!claim || claim.createdByUid !== auth.session.uid) {
    return expenseClaimNotFoundResponse();
  }

  if (!canTransitionExpenseStatus(claim.status, "submitted")) {
    return jsonNoStore(
      { error: "Cette note ne peut pas être soumise dans son état actuel" },
      { status: 409 }
    );
  }

  let body: unknown = {};
  try {
    body = await req.json();
  } catch {
    body = {};
  }
  const parsed = expenseSubmitSchema.safeParse(body);
  if (!parsed.success) {
    return jsonNoStore(
      {
        error: "Attestation sur l'honneur obligatoire",
        details: parsed.error.flatten(),
      },
      { status: 400 }
    );
  }

  for (const line of claim.lines) {
    if (line.attachmentIds.length === 0) {
      return jsonNoStore(
        {
          error: `Justificatif obligatoire pour la ligne « ${line.label} »`,
        },
        { status: 400 }
      );
    }
  }

  const now = new Date().toISOString();
  const isResubmission = claim.status === "rejected";
  let updated;
  try {
    updated = await transitionExpenseClaim({
      db: auth.session.db,
      claimId: claim.id,
      expectedStatus: claim.status,
      patch: {
        status: "submitted",
        submittedAt: now,
        attestedAt: now,
        rejectionReason: null,
        reviewedByUid: null,
        reviewedByDisplayName: null,
        reviewedAt: null,
      },
      historyEntry: {
        status: "submitted",
        at: now,
        byUid: auth.session.uid,
        byDisplayName: claim.submitterDisplayName,
      },
    });
  } catch (error) {
    if (error instanceof ExpenseTransitionConflictError) {
      return jsonNoStore({ error: error.message }, { status: 409 });
    }
    throw error;
  }

  logAuditAction(AUDIT_ACTIONS.EXPENSE_SUBMITTED, auth.session.uid, {
    resource: "expenseClaim",
    resourceId: claim.id,
    details: { totalTtcCents: claim.totalTtcCents, isResubmission },
    success: true,
  });

  after(async () => {
    await Promise.all([
      notifyManagersOfExpenseSubmit({
        db: auth.session.db,
        req,
        claim: updated,
        isResubmission,
      }),
      notifySubmitterOfExpenseSubmit({
        req,
        claim: updated,
        isResubmission,
      }),
    ]);
  });

  return expenseClaimJson(updated);
}
