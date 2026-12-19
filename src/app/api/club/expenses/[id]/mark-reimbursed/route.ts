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
import { amountTtcCentsInWords } from "@/lib/expenses/amounts";
import {
  invalidOriginResponse,
  requireExpenseManager,
} from "@/lib/expenses/api-auth";
import { expenseClaimJson } from "@/lib/expenses/claim-http";
import { notifySubmitterOfExpenseReimbursed } from "@/lib/expenses/dispatch-expense-notifications";
import { expenseMarkReimbursedSchema } from "@/lib/expenses/schema";
import { canTransitionExpenseStatus } from "@/lib/expenses/status";
import { expenseClaimNetPayableCents } from "@/lib/expenses/types";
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

  if (!canTransitionExpenseStatus(claim.status, "reimbursed")) {
    return jsonNoStore(
      { error: "Seules les notes validées peuvent être marquées remboursées" },
      { status: 409 }
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return jsonNoStore({ error: "JSON invalide" }, { status: 400 });
  }
  const parsed = expenseMarkReimbursedSchema.safeParse(body);
  if (!parsed.success) {
    return jsonNoStore(
      { error: "Données invalides", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const markerName =
    (await fetchUserDisplayName(auth.session.db, auth.session.uid, {
      tokenName: auth.session.tokenName,
      email: auth.session.email,
    })) ?? "Trésorier";

  const payableCents = expenseClaimNetPayableCents(claim);
  const amountInWords = amountTtcCentsInWords(payableCents);
  const now = new Date().toISOString();
  const reimbursement = {
    method: parsed.data.method,
    paidAt: parsed.data.paidAt,
    reference: parsed.data.reference,
    markedByUid: auth.session.uid,
    markedByDisplayName: markerName,
    amountTtcCents: payableCents,
    amountInWords,
  };

  let updated;
  try {
    updated = await transitionExpenseClaim({
      db: auth.session.db,
      claimId: claim.id,
      expectedStatus: claim.status,
      patch: {
        status: "reimbursed",
        reimbursement,
      },
      historyEntry: {
        status: "reimbursed",
        at: now,
        byUid: auth.session.uid,
        byDisplayName: markerName,
      },
    });
  } catch (error) {
    if (error instanceof ExpenseTransitionConflictError) {
      return jsonNoStore({ error: error.message }, { status: 409 });
    }
    throw error;
  }

  logAuditAction(AUDIT_ACTIONS.EXPENSE_REIMBURSED, auth.session.uid, {
    resource: "expenseClaim",
    resourceId: claim.id,
    details: {
      method: parsed.data.method,
      paidAt: parsed.data.paidAt,
      totalTtcCents: payableCents,
      selfManaged,
    },
    success: true,
  });

  after(async () => {
    await notifySubmitterOfExpenseReimbursed({
      req,
      claim: updated,
      amountInWords,
      paidAt: parsed.data.paidAt,
      method: parsed.data.method,
      reference: parsed.data.reference,
    });
  });

  return expenseClaimJson(updated);
}
