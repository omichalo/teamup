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

  if (!canTransitionExpenseStatus(claim.status, "approved")) {
    return jsonNoStore(
      { error: "Cette note ne peut pas être validée dans son état actuel" },
      { status: 409 }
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
        status: "approved",
        reviewedByUid: auth.session.uid,
        reviewedByDisplayName: reviewerName,
        reviewedAt: now,
        rejectionReason: null,
      },
      historyEntry: {
        status: "approved",
        at: now,
        byUid: auth.session.uid,
        byDisplayName: reviewerName,
      },
    });
  } catch (error) {
    if (error instanceof ExpenseTransitionConflictError) {
      return jsonNoStore({ error: error.message }, { status: 409 });
    }
    throw error;
  }

  logAuditAction(AUDIT_ACTIONS.EXPENSE_APPROVED, auth.session.uid, {
    resource: "expenseClaim",
    resourceId: claim.id,
    details: { totalTtcCents: claim.totalTtcCents, selfManaged },
    success: true,
  });

  after(async () => {
    await notifySubmitterOfExpenseDecision({
      req,
      claim: updated,
      kind: "approved",
    });
  });

  return expenseClaimJson(updated);
}
