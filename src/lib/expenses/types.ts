export const EXPENSE_STATUSES = [
  "draft",
  "submitted",
  "approved",
  "rejected",
  "reimbursed",
] as const;

export type ExpenseStatus = (typeof EXPENSE_STATUSES)[number];

export const EXPENSE_CATEGORIES = [
  "transport",
  "repas",
  "hebergement",
  "materiel",
  "affranchissement",
  "autre",
] as const;

export type ExpenseCategory = (typeof EXPENSE_CATEGORIES)[number];

export const EXPENSE_PAYOUT_METHODS = [
  "transfer",
  "cheque",
  "cash",
  "other",
] as const;

export type ExpensePayoutMethod = (typeof EXPENSE_PAYOUT_METHODS)[number];

export type ExpenseAttachment = {
  id: string;
  /** Présent côté serveur uniquement — jamais renvoyé au client. */
  storagePath?: string;
  mimeType: string;
  sizeBytes: number;
  fileName: string;
  uploadedByUid: string;
  createdAt: string;
};

export type ExpenseLine = {
  id: string;
  spentOn: string;
  category: ExpenseCategory;
  label: string;
  amountHtCents: number;
  vatCents: number;
  amountTtcCents: number;
  attachmentIds: string[];
};

export type ExpenseStatusHistoryEntry = {
  status: ExpenseStatus;
  at: string;
  byUid: string;
  /** Présent sur les nouvelles transitions ; absents sur l’historique legacy. */
  byDisplayName?: string | null;
  reason?: string | null;
};

export type ExpenseReimbursement = {
  method: ExpensePayoutMethod;
  paidAt: string;
  reference: string | null;
  markedByUid: string;
  markedByDisplayName: string;
  amountTtcCents: number;
  amountInWords: string;
};

export type ExpenseClaimAdvanceAllocation = {
  advanceId: string;
  amountCents: number;
};

export type ExpenseClaim = {
  id: string;
  createdByUid: string;
  submitterDisplayName: string;
  submitterEmail: string | null;
  mission: string;
  location: string;
  payoutMethodPreferred: ExpensePayoutMethod;
  payoutNote: string | null;
  status: ExpenseStatus;
  lines: ExpenseLine[];
  attachments: ExpenseAttachment[];
  totalHtCents: number;
  totalVatCents: number;
  totalTtcCents: number;
  currency: "EUR";
  createdAt: string;
  updatedAt: string;
  submittedAt: string | null;
  attestedAt: string | null;
  reviewedByUid: string | null;
  reviewedByDisplayName: string | null;
  reviewedAt: string | null;
  rejectionReason: string | null;
  reimbursement: ExpenseReimbursement | null;
  statusHistory: ExpenseStatusHistoryEntry[];
  /** Imputations d’avances figées à la validation. */
  advanceAllocations: ExpenseClaimAdvanceAllocation[];
  /** Net à rembourser après imputation ; null tant que la note n’est pas validée. */
  netPayableCents: number | null;
};

export function expenseClaimNetPayableCents(claim: ExpenseClaim): number {
  return claim.netPayableCents ?? claim.totalTtcCents;
}
