export const runtime = "nodejs";

import { after } from "next/server";
import { AUDIT_ACTIONS, logAuditAction } from "@/lib/auth/audit-logger";
import { validateOrigin } from "@/lib/auth/csrf-utils";
import { fetchUserDisplayName } from "@/lib/auth/resolve-display-name";
import { jsonNoStore } from "@/lib/http/cache-headers";
import {
  canManageExpenseClaim,
  isSelfManagedExpense,
} from "@/lib/expenses/access";
import {
  invalidOriginResponse,
  requireExpenseManager,
} from "@/lib/expenses/api-auth";
import { expenseClaimJson } from "@/lib/expenses/claim-http";
import { notifySubmitterOfExpenseDecision } from "@/lib/expenses/dispatch-expense-notifications";
import { expenseRejectSchema } from "@/lib/expenses/schema";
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

  const auth = await requireExpenseManager();
  if (!auth.ok) {
    return auth.response;
  }

  const { id } = await context.params;
  const claim = await getExpenseClaim(auth.session.db, id);
  if (!claim) {
    return jsonNoStore({ error: "Note introuvable" }, { status: 404 });
  }

  if (!canManageExpenseClaim({ role: auth.session.role })) {
    return jsonNoStore({ error: "Accès refusé" }, { status: 403 });
  }

  const selfManaged = isSelfManagedExpense({
    uid: auth.session.uid,
    createdByUid: claim.createdByUid,
  });

  if (!canTransitionExpenseStatus(claim.status, "rejected")) {
    return jsonNoStore(
      { error: "Cette note ne peut pas être refusée dans son état actuel" },
      { status: 409 }
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return jsonNoStore({ error: "JSON invalide" }, { status: 400 });
  }
  const parsed = expenseRejectSchema.safeParse(body);
  if (!parsed.success) {
    return jsonNoStore(
      { error: "Motif de refus requis", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const reviewerName =
    (await fetchUserDisplayName(auth.session.db, auth.session.uid, {
      tokenName: auth.session.tokenName,
      email: auth.session.email,
    })) ?? "Trésorier";

  const now = new Date().toISOString();
  let updated;
  try {
    updated = await transitionExpenseClaim({
      db: auth.session.db,
      claimId: claim.id,
      expectedStatus: claim.status,
      patch: {
        status: "rejected",
        reviewedByUid: auth.session.uid,
        reviewedByDisplayName: reviewerName,
        reviewedAt: now,
        rejectionReason: parsed.data.reason,
      },
      historyEntry: {
        status: "rejected",
        at: now,
        byUid: auth.session.uid,
        byDisplayName: reviewerName,
        reason: parsed.data.reason,
      },
    });
  } catch (error) {
    if (error instanceof ExpenseTransitionConflictError) {
      return jsonNoStore({ error: error.message }, { status: 409 });
    }
    throw error;
  }

  logAuditAction(AUDIT_ACTIONS.EXPENSE_REJECTED, auth.session.uid, {
    resource: "expenseClaim",
    resourceId: claim.id,
    details: { hasReason: true, selfManaged },
    success: true,
  });

  after(async () => {
    await notifySubmitterOfExpenseDecision({
      req,
      claim: updated,
      kind: "rejected",
      reason: parsed.data.reason,
    });
  });

  return expenseClaimJson(updated);
}
