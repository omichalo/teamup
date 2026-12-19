export const runtime = "nodejs";

import { AUDIT_ACTIONS, logAuditAction } from "@/lib/auth/audit-logger";
import { validateOrigin } from "@/lib/auth/csrf-utils";
import { jsonNoStore } from "@/lib/http/cache-headers";
import {
  invalidOriginResponse,
  requireExpenseManager,
} from "@/lib/expenses/api-auth";
import { expenseAdvanceRejectSchema } from "@/lib/expenses/advances/schema";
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
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return jsonNoStore({ error: "JSON invalide" }, { status: 400 });
  }
  const parsed = expenseAdvanceRejectSchema.safeParse(body);
  if (!parsed.success) {
    return jsonNoStore(
      { error: "Motif de refus obligatoire", details: parsed.error.flatten() },
      { status: 400 }
    );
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
    nextStatus: "rejected",
    managerName,
    reason: parsed.data.reason,
    patch: {
      reviewedByUid: auth.session.uid,
      reviewedByDisplayName: managerName,
      reviewedAt: now,
      rejectionReason: parsed.data.reason,
    },
  });
  if (!result.ok) {
    return result.response;
  }
  logAuditAction(AUDIT_ACTIONS.EXPENSE_ADVANCE_REJECTED, auth.session.uid, {
    resource: "expenseAdvance",
    resourceId: result.advance.id,
    success: true,
  });
  return expenseAdvanceJson(result.advance);
}
