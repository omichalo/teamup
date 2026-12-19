import {
  allocateAdvancesFifo,
  applyAllocationToRemaining,
  listOpenPaidAdvances,
} from "./allocate";
import type { ExpenseAdvance } from "./types";

function advance(
  patch: Partial<ExpenseAdvance> & Pick<ExpenseAdvance, "id">
): ExpenseAdvance {
  return {
    beneficiaryUid: "u1",
    beneficiaryDisplayName: "Alice",
    beneficiaryEmail: null,
    requestedByUid: "u1",
    amountCents: 10_000,
    remainingCents: 10_000,
    purpose: "Tournoi",
    status: "paid",
    currency: "EUR",
    createdAt: "2026-12-01T10:00:00.000Z",
    updatedAt: "2026-12-01T10:00:00.000Z",
    reviewedByUid: null,
    reviewedByDisplayName: null,
    reviewedAt: null,
    rejectionReason: null,
    payout: {
      method: "transfer",
      paidAt: "2026-12-01",
      reference: null,
      markedByUid: "t1",
      markedByDisplayName: "Tresorier",
    },
    dueAt: null,
    repaidAt: null,
    repaidCents: 0,
    repayment: null,
    statusHistory: [],
    ...patch,
  };
}

describe("allocateAdvancesFifo", () => {
  it("impute FIFO et calcule le net", () => {
    const plan = allocateAdvancesFifo({
      claimTotalCents: 12_000,
      advances: [
        advance({
          id: "a2",
          remainingCents: 4_000,
          payout: {
            method: "transfer",
            paidAt: "2026-12-05",
            reference: null,
            markedByUid: "t1",
            markedByDisplayName: "Tresorier",
          },
        }),
        advance({ id: "a1", remainingCents: 8_000 }),
      ],
    });
    expect(plan.allocations).toEqual([
      { advanceId: "a1", amountCents: 8_000 },
      { advanceId: "a2", amountCents: 4_000 },
    ]);
    expect(plan.netPayableCents).toBe(0);
    expect(plan.remainderCents).toBe(0);
  });

  it("laisse un reliquat si la note est inférieure", () => {
    const plan = allocateAdvancesFifo({
      claimTotalCents: 7_000,
      advances: [advance({ id: "a1", remainingCents: 10_000 })],
    });
    expect(plan.allocations).toEqual([{ advanceId: "a1", amountCents: 7_000 }]);
    expect(plan.netPayableCents).toBe(0);
    expect(plan.remainderCents).toBe(3_000);
    expect(plan.leftoverOpenCents).toBe(3_000);
  });

  it("ne traite pas une avance suivante intacte comme reliquat à rendre", () => {
    const plan = allocateAdvancesFifo({
      claimTotalCents: 5_000,
      advances: [
        advance({ id: "a1", remainingCents: 5_000 }),
        advance({
          id: "a2",
          remainingCents: 5_000,
          payout: {
            method: "transfer",
            paidAt: "2026-12-05",
            reference: null,
            markedByUid: "t1",
            markedByDisplayName: "Tresorier",
          },
        }),
      ],
    });
    expect(plan.allocations).toEqual([{ advanceId: "a1", amountCents: 5_000 }]);
    expect(plan.remainderCents).toBe(0);
    expect(plan.leftoverOpenCents).toBe(5_000);
  });

  it("à date de versement égale, impute d’abord l’avance versée en premier", () => {
    const laterIdFirstAlphabetically = advance({
      id: "a0",
      remainingCents: 4_000,
      createdAt: "2026-12-19T00:44:40.607Z",
      payout: {
        method: "transfer",
        paidAt: "2026-12-19",
        reference: null,
        markedByUid: "t1",
        markedByDisplayName: "Tresorier",
      },
      statusHistory: [
        {
          status: "paid",
          at: "2026-12-19T00:44:48.818Z",
          byUid: "t1",
        },
      ],
    });
    const earlierPayout = advance({
      id: "z9",
      remainingCents: 5_000,
      createdAt: "2026-12-19T00:32:50.903Z",
      payout: {
        method: "transfer",
        paidAt: "2026-12-19",
        reference: null,
        markedByUid: "t1",
        markedByDisplayName: "Tresorier",
      },
      statusHistory: [
        {
          status: "paid",
          at: "2026-12-19T00:43:29.538Z",
          byUid: "t1",
        },
      ],
    });
    const plan = allocateAdvancesFifo({
      claimTotalCents: 3_000,
      advances: [laterIdFirstAlphabetically, earlierPayout],
    });
    expect(plan.allocations).toEqual([{ advanceId: "z9", amountCents: 3_000 }]);
    expect(plan.remainderCents).toBe(2_000);
    expect(plan.leftoverOpenCents).toBe(6_000);
  });

  it("ignore les avances non versées", () => {
    expect(
      listOpenPaidAdvances([
        advance({ id: "a1", status: "approved", remainingCents: 5_000 }),
      ])
    ).toEqual([]);
  });

  it("refuse une allocation supérieure au solde", () => {
    expect(() => applyAllocationToRemaining(100, 200)).toThrow(
      /supérieure/
    );
  });
});
