import type { ExpensePayoutMethod } from "./types";

export function expensePayoutMethodLabel(method: ExpensePayoutMethod): string {
  switch (method) {
    case "transfer":
      return "Virement";
    case "cheque":
      return "Chèque";
    case "cash":
      return "Espèces";
    case "other":
      return "Autre";
  }
}
