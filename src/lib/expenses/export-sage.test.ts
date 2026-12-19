import { buildExpenseSageCsv } from "./export-sage";
import type { ExpenseClaim } from "./types";
import type { ExpenseAdvance } from "./advances/types";

function claim(patch: Partial<ExpenseClaim> = {}): ExpenseClaim {
  return {
    id: "claim1",
    createdByUid: "u1",
    submitterDisplayName: "Alice Martin",
    submitterEmail: null,
    mission: "Tournoi",
    location: "SQY",
    payoutMethodPreferred: "transfer",
    payoutNote: null,
    status: "reimbursed",
    lines: [
      {
        id: "l1",
        spentOn: "2026-12-01",
        category: "transport",
        label: "Train",
        amountHtCents: 12000,
        vatCents: 0,
        amountTtcCents: 12000,
        attachmentIds: [],
      },
    ],
    attachments: [],
    totalHtCents: 12000,
    totalVatCents: 0,
    totalTtcCents: 12000,
    currency: "EUR",
    createdAt: "2026-12-01T10:00:00.000Z",
    updatedAt: "2026-12-02T10:00:00.000Z",
    submittedAt: "2026-12-01T10:00:00.000Z",
    attestedAt: "2026-12-01T10:00:00.000Z",
    reviewedByUid: "t1",
    reviewedByDisplayName: "Tresorier",
    reviewedAt: "2026-12-02T10:00:00.000Z",
    rejectionReason: null,
    reimbursement: {
      method: "transfer",
      paidAt: "2026-12-03",
      reference: null,
      markedByUid: "t1",
      markedByDisplayName: "Tresorier",
      amountTtcCents: 4000,
      amountInWords: "quarante euros",
    },
    statusHistory: [],
    advanceAllocations: [{ advanceId: "adv1", amountCents: 8000 }],
    netPayableCents: 4000,
    ...patch,
  };
}

function advance(): ExpenseAdvance {
  return {
    id: "adv1",
    beneficiaryUid: "u1",
    beneficiaryDisplayName: "Alice Martin",
    beneficiaryEmail: null,
    requestedByUid: "u1",
    amountCents: 8000,
    remainingCents: 0,
    purpose: "Tournoi",
    status: "settled",
    currency: "EUR",
    createdAt: "2026-11-20T10:00:00.000Z",
    updatedAt: "2026-12-02T10:00:00.000Z",
    reviewedByUid: "t1",
    reviewedByDisplayName: "Tresorier",
    reviewedAt: "2026-11-21T10:00:00.000Z",
    rejectionReason: null,
    payout: {
      method: "transfer",
      paidAt: "2026-11-22",
      reference: null,
      markedByUid: "t1",
      markedByDisplayName: "Tresorier",
    },
    dueAt: null,
    repaidAt: null,
    repaidCents: 0,
    repayment: null,
    statusHistory: [],
  };
}

describe("buildExpenseSageCsv", () => {
  it("exporte versement, imputation et net", () => {
    const csv = buildExpenseSageCsv([claim()], [advance()]);
    expect(csv).toContain("467400");
    expect(csv).toContain("imputation avance");
    expect(csv).toContain("80,00");
    expect(csv).toContain("40,00");
  });

  it("exporte le retour de reliquat", () => {
    const csv = buildExpenseSageCsv(
      [],
      [
        {
          ...advance(),
          status: "settled",
          repaidCents: 2500,
          repaidAt: "2026-12-10T10:00:00.000Z",
          repayment: {
            method: "transfer",
            paidAt: "2026-12-10",
            reference: null,
            markedByUid: "t1",
            markedByDisplayName: "Tresorier",
          },
        },
      ]
    );
    expect(csv).toContain("retour avance");
    expect(csv).toContain("25,00");
  });
});
