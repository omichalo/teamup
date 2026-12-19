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
import { expenseApproveWithAdvancesSchema } from "@/lib/expenses/advances/schema";
import {
  ExpenseAdvanceAllocationError,
  approveExpenseClaimWithAdvances,
} from "@/lib/expenses/advances/approve-claim";
import { notifyBeneficiaryOfAdvanceDue } from "@/lib/expenses/advances/dispatch-notifications";
import { canTransitionExpenseStatus } from "@/lib/expenses/status";
import {
  ExpenseTransitionConflictError,
  getExpenseClaim,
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

  let body: unknown = {};
  try {
    const text = await req.text();
    body = text ? JSON.parse(text) : {};
  } catch {
    return jsonNoStore({ error: "JSON invalide" }, { status: 400 });
  }
  const parsed = expenseApproveWithAdvancesSchema.safeParse(body);
  if (!parsed.success) {
    return jsonNoStore(
      { error: "Données invalides", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const reviewerName =
    (await fetchUserDisplayName(auth.session.db, auth.session.uid, {
      tokenName: auth.session.tokenName,
      email: auth.session.email,
    })) ?? "Trésorier";

  let result;
  try {
    result = await approveExpenseClaimWithAdvances({
      db: auth.session.db,
      claim,
      reviewerUid: auth.session.uid,
      reviewerName,
      ...(parsed.data.remainderAction
        ? { remainderAction: parsed.data.remainderAction }
        : {}),
    });
  } catch (error) {
    if (error instanceof ExpenseTransitionConflictError) {
      return jsonNoStore({ error: error.message }, { status: 409 });
    }
    if (error instanceof ExpenseAdvanceAllocationError) {
      return jsonNoStore({ error: error.message }, { status: 400 });
    }
    throw error;
  }
  const updated = result.claim;

  logAuditAction(AUDIT_ACTIONS.EXPENSE_APPROVED, auth.session.uid, {
    resource: "expenseClaim",
    resourceId: claim.id,
    details: {
      totalTtcCents: claim.totalTtcCents,
      netPayableCents: updated.netPayableCents,
      selfManaged,
    },
    success: true,
  });
  if ((updated.advanceAllocations ?? []).length > 0) {
    logAuditAction(AUDIT_ACTIONS.EXPENSE_ADVANCE_ALLOCATED, auth.session.uid, {
      resource: "expenseClaim",
      resourceId: claim.id,
      details: {
        allocationCount: updated.advanceAllocations.length,
        netPayableCents: updated.netPayableCents,
      },
      success: true,
    });
  }
  for (const due of result.dueAdvances) {
    logAuditAction(AUDIT_ACTIONS.EXPENSE_ADVANCE_DUE, auth.session.uid, {
      resource: "expenseAdvance",
      resourceId: due.id,
      details: { remainingCents: due.remainingCents },
      success: true,
    });
  }

  after(async () => {
    await notifySubmitterOfExpenseDecision({
      req,
      claim: updated,
      kind: "approved",
    });
    for (const due of result.dueAdvances) {
      await notifyBeneficiaryOfAdvanceDue({ req, advance: due });
    }
  });

  return expenseClaimJson(updated);
}
