export const runtime = "nodejs";

import { jsonNoStore } from "@/lib/http/cache-headers";
import { requireExpenseSubmitter } from "@/lib/expenses/api-auth";
import { canAccessExpenseAdvance } from "@/lib/expenses/advances/access";
import { expenseAdvanceNotFoundResponse } from "@/lib/expenses/advances/http";
import { getExpenseAdvance } from "@/lib/expenses/advances/store";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_req: Request, context: RouteContext) {
  const auth = await requireExpenseSubmitter();
  if (!auth.ok) {
    return auth.response;
  }
  const { id } = await context.params;
  const advance = await getExpenseAdvance(auth.session.db, id);
  if (
    !advance ||
    !canAccessExpenseAdvance({
      role: auth.session.role,
      uid: auth.session.uid,
      advance,
    })
  ) {
    return expenseAdvanceNotFoundResponse();
  }
  return jsonNoStore({ advance });
}
