import type { ExpenseStatus } from "./types";

const TRANSITIONS: Record<ExpenseStatus, readonly ExpenseStatus[]> = {
  draft: ["submitted"],
  submitted: ["approved", "rejected"],
  approved: ["reimbursed"],
  // Resoumission directe après correction, ou retour brouillon si abandon.
  rejected: ["draft", "submitted"],
  reimbursed: [],
};

export function canTransitionExpenseStatus(
  from: ExpenseStatus,
  to: ExpenseStatus
): boolean {
  return TRANSITIONS[from].includes(to);
}

export function expenseStatusLabel(status: ExpenseStatus): string {
  switch (status) {
    case "draft":
      return "Brouillon";
    case "submitted":
      return "Soumise";
    case "approved":
      return "Validée";
    case "rejected":
      return "Refusée";
    case "reimbursed":
      return "Remboursée";
  }
}
