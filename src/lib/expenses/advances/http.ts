import { jsonNoStore } from "@/lib/http/cache-headers";
import type { ExpenseAdvance } from "./types";

export function expenseAdvanceNotFoundResponse() {
  return jsonNoStore({ error: "Avance introuvable" }, { status: 404 });
}

export function expenseAdvanceJson(
  advance: ExpenseAdvance,
  init?: { status?: number }
) {
  return jsonNoStore(
    { advance },
    init?.status ? { status: init.status } : undefined
  );
}
