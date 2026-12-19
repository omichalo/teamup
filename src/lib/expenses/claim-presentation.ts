import { expensePayoutMethodLabel } from "./payout-labels";
import { expenseStatusLabel } from "./status";
import {
  expenseClaimNetPayableCents,
  type ExpenseClaim,
  type ExpenseStatus,
} from "./types";

export type ExpenseTimelineItem = {
  id: string;
  at: string;
  title: string;
  detail: string | null;
};

export type ExpenseActionQueueSummary = {
  toValidateCount: number;
  toValidateCents: number;
  toReimburseCount: number;
  toReimburseCents: number;
};

/** Note soumise après au moins un refus dans l’historique. */
export function isExpenseClaimResubmitted(claim: ExpenseClaim): boolean {
  if (claim.status !== "submitted") {
    return false;
  }
  return claim.statusHistory.some((entry) => entry.status === "rejected");
}

export function expenseClaimNextStep(claim: ExpenseClaim): string | null {
  switch (claim.status) {
    case "draft":
      return "Complétez la note, joignez le justificatif, puis soumettez-la.";
    case "rejected":
      return claim.rejectionReason
        ? `Corrigez puis resoumettez — ${claim.rejectionReason}`
        : "Corrigez la note puis resoumettez-la.";
    case "submitted":
      return isExpenseClaimResubmitted(claim)
        ? "Corrigée — en attente d’une nouvelle validation."
        : "En attente de validation.";
    case "approved":
      return expenseClaimNetPayableCents(claim) === 0
        ? "Validée — soldée par avance, aucun virement à effectuer."
        : "Validée — le remboursement sera enregistré dès qu’il aura été effectué.";
    case "reimbursed":
      return null;
  }
}

function formatDayFr(iso: string): string {
  const day = iso.slice(0, 10);
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(day);
  if (!match) {
    return day;
  }
  return `${match[3]}/${match[2]}/${match[1]}`;
}

function historyTitle(status: ExpenseStatus, resubmittedSubmit: boolean): string {
  if (status === "submitted" && resubmittedSubmit) {
    return "Resoumise";
  }
  return expenseStatusLabel(status);
}

/**
 * Chronologie lisible à partir de statusHistory + champs métier courants.
 * Les motifs / validateurs ne sont fiables que pour la dernière décision encore
 * présente sur la note (le motif est effacé à la resoumission).
 */
export function buildExpenseClaimTimeline(
  claim: ExpenseClaim
): ExpenseTimelineItem[] {
  const sorted = [...claim.statusHistory].sort((a, b) =>
    a.at.localeCompare(b.at)
  );
  let sawRejected = false;
  const items: ExpenseTimelineItem[] = [];

  const latestIndexByStatus = new Map<ExpenseStatus, number>();
  for (const [index, entry] of sorted.entries()) {
    latestIndexByStatus.set(entry.status, index);
  }

  for (const [index, entry] of sorted.entries()) {
    const resubmittedSubmit = entry.status === "submitted" && sawRejected;
    if (entry.status === "rejected") {
      sawRejected = true;
    }

    let detail: string | null = null;
    const isLatestOfStatus = latestIndexByStatus.get(entry.status) === index;

    if (entry.reason) {
      detail = `Motif : ${entry.reason}`;
    } else if (
      entry.status === "rejected" &&
      isLatestOfStatus &&
      claim.rejectionReason
    ) {
      detail = `Motif : ${claim.rejectionReason}`;
    }

    if (entry.status === "reimbursed" && claim.reimbursement) {
      const parts = [
        expensePayoutMethodLabel(claim.reimbursement.method),
        claim.reimbursement.reference?.trim()
          ? `réf. ${claim.reimbursement.reference.trim()}`
          : null,
      ].filter(Boolean);
      detail = parts.length > 0 ? parts.join(" — ") : detail;
    } else if (entry.byDisplayName) {
      detail = detail
        ? `${detail} · Par ${entry.byDisplayName}`
        : `Par ${entry.byDisplayName}`;
    } else if (
      entry.status === "approved" &&
      isLatestOfStatus &&
      claim.reviewedByDisplayName
    ) {
      detail = detail
        ? `${detail} · Par ${claim.reviewedByDisplayName}`
        : `Par ${claim.reviewedByDisplayName}`;
    }

    items.push({
      id: `${entry.status}-${entry.at}-${index}`,
      at: formatDayFr(entry.at),
      title: historyTitle(entry.status, resubmittedSubmit),
      detail,
    });
  }

  return items;
}

export function summarizeExpenseActionQueue(
  claims: ExpenseClaim[]
): ExpenseActionQueueSummary {
  let toValidateCount = 0;
  let toValidateCents = 0;
  let toReimburseCount = 0;
  let toReimburseCents = 0;

  for (const claim of claims) {
    if (claim.status === "submitted") {
      toValidateCount += 1;
      toValidateCents += claim.totalTtcCents;
    } else if (claim.status === "approved") {
      toReimburseCount += 1;
      toReimburseCents += expenseClaimNetPayableCents(claim);
    }
  }

  return {
    toValidateCount,
    toValidateCents,
    toReimburseCount,
    toReimburseCents,
  };
}
