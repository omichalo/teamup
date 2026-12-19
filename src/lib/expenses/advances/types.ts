import type { ExpensePayoutMethod } from "@/lib/expenses/types";

export const EXPENSE_ADVANCE_STATUSES = [
  "requested",
  "approved",
  "rejected",
  "paid",
  "due",
  "settled",
] as const;

export type ExpenseAdvanceStatus = (typeof EXPENSE_ADVANCE_STATUSES)[number];

export type ExpenseAdvanceHistoryEntry = {
  status: ExpenseAdvanceStatus;
  at: string;
  byUid: string;
  byDisplayName?: string | null;
  reason?: string | null;
};

export type ExpenseAdvancePayout = {
  method: ExpensePayoutMethod;
  paidAt: string;
  reference: string | null;
  markedByUid: string;
  markedByDisplayName: string;
};

export type ExpenseAdvanceAllocation = {
  advanceId: string;
  amountCents: number;
};

export type ExpenseAdvance = {
  id: string;
  beneficiaryUid: string;
  beneficiaryDisplayName: string;
  beneficiaryEmail: string | null;
  requestedByUid: string;
  amountCents: number;
  remainingCents: number;
  purpose: string;
  status: ExpenseAdvanceStatus;
  currency: "EUR";
  createdAt: string;
  updatedAt: string;
  reviewedByUid: string | null;
  reviewedByDisplayName: string | null;
  reviewedAt: string | null;
  rejectionReason: string | null;
  payout: ExpenseAdvancePayout | null;
  dueAt: string | null;
  repaidAt: string | null;
  repaidCents: number;
  repayment: ExpenseAdvancePayout | null;
  statusHistory: ExpenseAdvanceHistoryEntry[];
};

export const EXPENSE_ADVANCE_REMAINDER_ACTIONS = ["keep_open", "due"] as const;
export type ExpenseAdvanceRemainderAction =
  (typeof EXPENSE_ADVANCE_REMAINDER_ACTIONS)[number];
