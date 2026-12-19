import { fetchUserDisplayName } from "@/lib/auth/resolve-display-name";
import type { ExpenseSessionAuth } from "@/lib/expenses/api-auth";
import { canTransitionExpenseAdvanceStatus } from "./status";
import {
  ExpenseAdvanceConflictError,
  getExpenseAdvance,
  transitionExpenseAdvance,
} from "./store";
import type { ExpenseAdvance, ExpenseAdvanceStatus } from "./types";
import { expenseAdvanceNotFoundResponse } from "./http";
import { jsonNoStore } from "@/lib/http/cache-headers";

export async function loadManagedAdvance(
  session: ExpenseSessionAuth,
  id: string
): Promise<
  | { ok: true; advance: ExpenseAdvance }
  | { ok: false; response: ReturnType<typeof jsonNoStore> }
> {
  const advance = await getExpenseAdvance(session.db, id);
  if (!advance) {
    return { ok: false, response: expenseAdvanceNotFoundResponse() };
  }
  return { ok: true, advance };
}

export async function resolveManagerName(
  session: ExpenseSessionAuth
): Promise<string> {
  return (
    (await fetchUserDisplayName(session.db, session.uid, {
      tokenName: session.tokenName,
      email: session.email,
    })) ?? "Trésorier"
  );
}

export async function runAdvanceTransition(params: {
  session: ExpenseSessionAuth;
  advance: ExpenseAdvance;
  nextStatus: ExpenseAdvanceStatus;
  patch: Record<string, unknown>;
  reason?: string | null;
  managerName: string;
}): Promise<
  | { ok: true; advance: ExpenseAdvance }
  | { ok: false; response: ReturnType<typeof jsonNoStore> }
> {
  if (!canTransitionExpenseAdvanceStatus(params.advance.status, params.nextStatus)) {
    return {
      ok: false,
      response: jsonNoStore(
        { error: "Cette avance ne peut pas changer d’état ainsi" },
        { status: 409 }
      ),
    };
  }
  const now = new Date().toISOString();
  try {
    const updated = await transitionExpenseAdvance({
      db: params.session.db,
      advanceId: params.advance.id,
      expectedStatus: params.advance.status,
      patch: { ...params.patch, status: params.nextStatus },
      historyEntry: {
        status: params.nextStatus,
        at: now,
        byUid: params.session.uid,
        byDisplayName: params.managerName,
        reason: params.reason ?? null,
      },
    });
    return { ok: true, advance: updated };
  } catch (error) {
    if (error instanceof ExpenseAdvanceConflictError) {
      return {
        ok: false,
        response: jsonNoStore({ error: error.message }, { status: 409 }),
      };
    }
    throw error;
  }
}
