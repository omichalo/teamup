"use client";

import Alert from "@mui/material/Alert";
import { amountTtcCentsInWords } from "@/lib/expenses/amounts";
import {
  expenseClaimNextStep,
  isExpenseClaimResubmitted,
} from "@/lib/expenses/claim-presentation";
import { expensePayoutMethodLabel } from "@/lib/expenses/payout-labels";
import type { ExpenseClaim } from "@/lib/expenses/types";
import { formatExpenseDateFr } from "./expense-claim-list-helpers";

export function ExpenseClaimStatusAlerts({
  claim,
}: {
  claim: ExpenseClaim | null;
}) {
  if (!claim || claim.status === "draft") {
    return null;
  }

  if (claim.status === "submitted") {
    const nextStep = expenseClaimNextStep(claim);
    return (
      <Alert severity="info">
        {isExpenseClaimResubmitted(claim) && nextStep
          ? nextStep
          : "Note en attente de validation. Vous serez informé(e) dès qu'elle sera traitée."}
      </Alert>
    );
  }

  if (claim.status === "approved") {
    return (
      <Alert severity="success">
        Note validée. Le remboursement sera enregistré dès qu&apos;il aura été
        effectué.
      </Alert>
    );
  }

  if (claim.status === "rejected") {
    return (
      <Alert severity="warning">
        Note refusée
        {claim.rejectionReason ? ` : ${claim.rejectionReason}` : "."} Corrigez
        puis resoumettez.
      </Alert>
    );
  }

  if (claim.status === "reimbursed" && claim.reimbursement) {
    const { paidAt, method, reference, amountTtcCents } = claim.reimbursement;
    const parts = [
      `Remboursée le ${formatExpenseDateFr(paidAt)}`,
      amountTtcCentsInWords(amountTtcCents),
      expensePayoutMethodLabel(method),
    ];
    if (reference?.trim()) {
      parts.push(`réf. ${reference.trim()}`);
    }
    return <Alert severity="success">{parts.join(" — ")}</Alert>;
  }

  if (claim.status === "reimbursed") {
    return <Alert severity="success">Note remboursée.</Alert>;
  }

  return null;
}
