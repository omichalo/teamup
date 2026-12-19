export const runtime = "nodejs";

import { AUDIT_ACTIONS, logAuditAction } from "@/lib/auth/audit-logger";
import { validateOrigin } from "@/lib/auth/csrf-utils";
import {
  invalidOriginResponse,
  requireExpenseManager,
} from "@/lib/expenses/api-auth";
import { expenseAdvanceJson } from "@/lib/expenses/advances/http";
import {
  loadManagedAdvance,
  resolveManagerName,
  runAdvanceTransition,
} from "@/lib/expenses/advances/manager-action";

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
  const loaded = await loadManagedAdvance(auth.session, id);
  if (!loaded.ok) {
    return loaded.response;
  }
  const managerName = await resolveManagerName(auth.session);
  const now = new Date().toISOString();
  const result = await runAdvanceTransition({
    session: auth.session,
    advance: loaded.advance,
    nextStatus: "approved",
    managerName,
    patch: {
      reviewedByUid: auth.session.uid,
      reviewedByDisplayName: managerName,
      reviewedAt: now,
      rejectionReason: null,
    },
  });
  if (!result.ok) {
    return result.response;
  }
  logAuditAction(AUDIT_ACTIONS.EXPENSE_ADVANCE_APPROVED, auth.session.uid, {
    resource: "expenseAdvance",
    resourceId: result.advance.id,
    details: { amountCents: result.advance.amountCents },
    success: true,
  });
  return expenseAdvanceJson(result.advance);
}
