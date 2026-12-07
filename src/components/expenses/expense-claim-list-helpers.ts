import type { ExpenseClaim, ExpenseStatus } from "@/lib/expenses/types";

const STATUS_LIST_PRIORITY: Record<ExpenseStatus, number> = {
  rejected: 0,
  draft: 1,
  submitted: 2,
  approved: 3,
  reimbursed: 4,
};

/** Affiche une date ISO (AAAA-MM-JJ ou datetime) en JJ/MM/AAAA. */
export function formatExpenseDateFr(iso: string): string {
  const day = iso.slice(0, 10);
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(day);
  if (!match) {
    return day;
  }
  return `${match[3]}/${match[2]}/${match[1]}`;
}

export function expenseClaimPrimaryActionLabel(claim: ExpenseClaim): string {
  switch (claim.status) {
    case "draft":
      return "Continuer";
    case "rejected":
      return "Corriger";
    default:
      return "Consulter";
  }
}

export function expenseClaimMetaLine(claim: ExpenseClaim): string {
  switch (claim.status) {
    case "draft":
      return `Brouillon · modifié le ${formatExpenseDateFr(claim.updatedAt)}`;
    case "submitted":
      return `Soumise le ${formatExpenseDateFr(claim.submittedAt ?? claim.updatedAt)}`;
    case "approved":
      return `Validée le ${formatExpenseDateFr(claim.reviewedAt ?? claim.updatedAt)}`;
    case "rejected":
      return `Refusée le ${formatExpenseDateFr(claim.reviewedAt ?? claim.updatedAt)}`;
    case "reimbursed":
      return `Remboursée le ${formatExpenseDateFr(claim.reimbursement?.paidAt ?? claim.updatedAt)}`;
  }
}

/** Tri « mes notes » : actions en premier (refus / brouillon), puis récence. */
export function sortMyExpenseClaims(claims: ExpenseClaim[]): ExpenseClaim[] {
  return [...claims].sort((a, b) => {
    const byStatus =
      STATUS_LIST_PRIORITY[a.status] - STATUS_LIST_PRIORITY[b.status];
    if (byStatus !== 0) {
      return byStatus;
    }
    return b.updatedAt.localeCompare(a.updatedAt);
  });
}
