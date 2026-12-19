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
import { EXPENSE_ADVANCE_SAGE_ACCOUNT } from "./advances/constants";
import type { ExpenseAdvance } from "./advances/types";
import { expenseClaimNetPayableCents } from "./types";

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

function advancePieceRef(advance: ExpenseAdvance, suffix: string): string {
  const compact = `AV${advance.id.replace(/[^A-Za-z0-9]/g, "").slice(0, 11)}${suffix}`;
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
export function buildExpenseSageCsv(
  claims: ExpenseClaim[],
  advances: ExpenseAdvance[] = []
): string {
  const rows: SageLine[] = [];

  for (const advance of advances) {
    if (!advance.payout) {
      continue;
    }
    if (
      advance.status !== "paid" &&
      advance.status !== "due" &&
      advance.status !== "settled"
    ) {
      continue;
    }
    const treasury = treasuryForMethod(advance.payout.method);
    const piece = advancePieceRef(advance, "P");
    const label = truncateSageLabel(
      `${advance.beneficiaryDisplayName} avance ${advance.purpose}`
    );
    rows.push({
      journal: treasury.journal,
      date: advance.payout.paidAt,
      piece,
      account: EXPENSE_ADVANCE_SAGE_ACCOUNT,
      label,
      debit: formatAmount(advance.amountCents),
      credit: "",
    });
    rows.push({
      journal: treasury.journal,
      date: advance.payout.paidAt,
      piece,
      account: treasury.account,
      label,
      debit: "",
      credit: formatAmount(advance.amountCents),
    });

    if (advance.repayment && advance.repaidCents > 0) {
      const repayTreasury = treasuryForMethod(advance.repayment.method);
      const repayPiece = advancePieceRef(advance, "R");
      const repayLabel = truncateSageLabel(
        `${advance.beneficiaryDisplayName} retour avance`
      );
      rows.push({
        journal: repayTreasury.journal,
        date: advance.repayment.paidAt,
        piece: repayPiece,
        account: repayTreasury.account,
        label: repayLabel,
        debit: formatAmount(advance.repaidCents),
        credit: "",
      });
      rows.push({
        journal: repayTreasury.journal,
        date: advance.repayment.paidAt,
        piece: repayPiece,
        account: EXPENSE_ADVANCE_SAGE_ACCOUNT,
        label: repayLabel,
        debit: "",
        credit: formatAmount(advance.repaidCents),
      });
    }
  }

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

    const allocatedCents = (claim.advanceAllocations ?? []).reduce(
      (sum, row) => sum + row.amountCents,
      0
    );
    if (allocatedCents > 0) {
      const allocPiece = pieceRef(claim, "I");
      const allocLabel = truncateSageLabel(
        `${claim.submitterDisplayName} imputation avance`
      );
      rows.push({
        journal: SAGE_JOURNALS.general,
        date,
        piece: allocPiece,
        account: EXPENSE_PAYABLE_ACCOUNT,
        label: allocLabel,
        debit: formatAmount(allocatedCents),
        credit: "",
      });
      rows.push({
        journal: SAGE_JOURNALS.general,
        date,
        piece: allocPiece,
        account: EXPENSE_ADVANCE_SAGE_ACCOUNT,
        label: allocLabel,
        debit: "",
        credit: formatAmount(allocatedCents),
      });
    }

    if (claim.status === "reimbursed" && claim.reimbursement) {
      const paidDate = claim.reimbursement.paidAt;
      const treasury = treasuryForMethod(claim.reimbursement.method);
      const piece = pieceRef(claim, "R");
      const payable = expenseClaimNetPayableCents(claim);
      const payLabel = truncateSageLabel(
        `${claim.submitterDisplayName} remb. ${expensePayoutMethodLabel(claim.reimbursement.method)}`
      );
      if (payable > 0) {
        rows.push({
          journal: treasury.journal,
          date: paidDate,
          piece,
          account: EXPENSE_PAYABLE_ACCOUNT,
          label: payLabel,
          debit: formatAmount(payable),
          credit: "",
        });
        rows.push({
          journal: treasury.journal,
          date: paidDate,
          piece,
          account: treasury.account,
          label: payLabel,
          debit: "",
          credit: formatAmount(payable),
        });
      }
    }
  }

  return toCsv(rows);
}
