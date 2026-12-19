export const runtime = "nodejs";

import { AUDIT_ACTIONS, logAuditAction } from "@/lib/auth/audit-logger";
import { validateOrigin } from "@/lib/auth/csrf-utils";
import { jsonNoStore } from "@/lib/http/cache-headers";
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
  if (loaded.advance.remainingCents <= 0) {
    return jsonNoStore(
      { error: "Cette avance n’a plus de reliquat à rouvrir" },
      { status: 409 }
    );
  }
  const managerName = await resolveManagerName(auth.session);
  const result = await runAdvanceTransition({
    session: auth.session,
    advance: loaded.advance,
    nextStatus: "paid",
    managerName,
    patch: { dueAt: null },
  });
  if (!result.ok) {
    return result.response;
  }
  logAuditAction(AUDIT_ACTIONS.EXPENSE_ADVANCE_REOPENED, auth.session.uid, {
    resource: "expenseAdvance",
    resourceId: result.advance.id,
    details: { remainingCents: result.advance.remainingCents },
    success: true,
  });
  return expenseAdvanceJson(result.advance);
}
