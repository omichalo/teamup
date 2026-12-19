import type { ExpenseAdvanceStatus } from "./types";

const TRANSITIONS: Record<
  ExpenseAdvanceStatus,
  readonly ExpenseAdvanceStatus[]
> = {
  requested: ["approved", "rejected"],
  approved: ["paid"],
  rejected: [],
  paid: ["settled", "due"],
  due: ["settled", "paid"],
  settled: [],
};

export function canTransitionExpenseAdvanceStatus(
  from: ExpenseAdvanceStatus,
  to: ExpenseAdvanceStatus
): boolean {
  return TRANSITIONS[from].includes(to);
}

export function expenseAdvanceStatusLabel(status: ExpenseAdvanceStatus): string {
  switch (status) {
    case "requested":
      return "Demandée";
    case "approved":
      return "Validée";
    case "rejected":
      return "Refusée";
    case "paid":
      return "Versée";
    case "due":
      return "À rendre";
    case "settled":
      return "Soldée";
  }
}
