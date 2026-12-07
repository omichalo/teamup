import {
  SAGE_ACCOUNTS,
  SAGE_JOURNALS,
  SAGE_LABEL_MAX,
  SAGE_PIECE_MAX,
} from "@/lib/accounting-export/chart";
import { truncateSageLabel } from "@/lib/accounting-export/format-sage";
import {
  EXPENSE_CATEGORY_SAGE_ACCOUNT,
  EXPENSE_PAYABLE_ACCOUNT,
  expenseCategoryLabel,
} from "./categories";
import { expensePayoutMethodLabel } from "./payout-labels";
import type { ExpenseClaim, ExpensePayoutMethod } from "./types";

function treasuryForMethod(method: ExpensePayoutMethod): {
  journal: string;
  account: string;
} {
  switch (method) {
    case "cash":
      return { journal: SAGE_JOURNALS.cash, account: SAGE_ACCOUNTS.cash };
    case "cheque":
      return {
        journal: SAGE_JOURNALS.bank,
        account: SAGE_ACCOUNTS.chequesToDeposit,
      };
    case "transfer":
    case "other":
    default:
      return { journal: SAGE_JOURNALS.bank, account: SAGE_ACCOUNTS.bankTransfer };
  }
}

function pieceRef(claim: ExpenseClaim, suffix: string): string {
  const compact = `NDF${claim.id.replace(/[^A-Za-z0-9]/g, "").slice(0, 10)}${suffix}`;
  return compact.slice(0, SAGE_PIECE_MAX).toUpperCase();
}

function formatAmount(cents: number): string {
  return (cents / 100).toFixed(2).replace(".", ",");
}

function csvEscape(value: string): string {
  if (value.includes(";") || value.includes('"') || value.includes("\n")) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

type SageLine = {
  journal: string;
  date: string;
  piece: string;
  account: string;
  label: string;
  debit: string;
  credit: string;
};

function toCsv(rows: SageLine[]): string {
  const header = "Journal;Date;Piece;Compte;Libelle;Debit;Credit";
  const body = rows.map((row) =>
    [
      row.journal,
      row.date,
      row.piece,
      row.account,
      csvEscape(row.label.slice(0, SAGE_LABEL_MAX)),
      row.debit,
      row.credit,
    ].join(";")
  );
  return [header, ...body].join("\n");
}

/**
 * Export simplifié : à l'approbation (charge / dette) et au remboursement
 * (dette / trésorerie) pour les notes approved + reimbursed.
 */
export function buildExpenseSageCsv(claims: ExpenseClaim[]): string {
  const rows: SageLine[] = [];

  for (const claim of claims) {
    if (claim.status !== "approved" && claim.status !== "reimbursed") {
      continue;
    }
    const date = (claim.reviewedAt ?? claim.submittedAt ?? claim.updatedAt).slice(
      0,
      10
    );
    const labelBase = truncateSageLabel(
      `${claim.submitterDisplayName} ${claim.mission}`
    );

    for (const line of claim.lines) {
      const chargeAccount = EXPENSE_CATEGORY_SAGE_ACCOUNT[line.category];
      const piece = pieceRef(claim, "A");
      const lineLabel = truncateSageLabel(
        `${labelBase} · ${expenseCategoryLabel(line.category)}`
      );
      rows.push({
        journal: SAGE_JOURNALS.general,
        date,
        piece,
        account: chargeAccount,
        label: lineLabel,
        debit: formatAmount(line.amountTtcCents),
        credit: "",
      });
      rows.push({
        journal: SAGE_JOURNALS.general,
        date,
        piece,
        account: EXPENSE_PAYABLE_ACCOUNT,
        label: lineLabel,
        debit: "",
        credit: formatAmount(line.amountTtcCents),
      });
    }

    if (claim.status === "reimbursed" && claim.reimbursement) {
      const paidDate = claim.reimbursement.paidAt;
      const treasury = treasuryForMethod(claim.reimbursement.method);
      const piece = pieceRef(claim, "R");
      const payLabel = truncateSageLabel(
        `${claim.submitterDisplayName} remb. ${expensePayoutMethodLabel(claim.reimbursement.method)}`
      );
      rows.push({
        journal: treasury.journal,
        date: paidDate,
        piece,
        account: EXPENSE_PAYABLE_ACCOUNT,
        label: payLabel,
        debit: formatAmount(claim.reimbursement.amountTtcCents),
        credit: "",
      });
      rows.push({
        journal: treasury.journal,
        date: paidDate,
        piece,
        account: treasury.account,
        label: payLabel,
        debit: "",
        credit: formatAmount(claim.reimbursement.amountTtcCents),
      });
    }
  }

  return toCsv(rows);
}
