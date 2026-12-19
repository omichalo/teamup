import {
  buildExpenseClaimTimeline,
  expenseClaimNextStep,
  isExpenseClaimResubmitted,
  summarizeExpenseActionQueue,
} from "./claim-presentation";
import type { ExpenseClaim } from "./types";

function baseClaim(
  patch: Partial<ExpenseClaim> & Pick<ExpenseClaim, "status">
): ExpenseClaim {
  return {
    id: "c1",
    createdByUid: "u1",
    submitterDisplayName: "Alice",
    submitterEmail: null,
    mission: "Mission",
    location: "SQY",
    payoutMethodPreferred: "transfer",
    payoutNote: null,
    lines: [],
    attachments: [],
    totalHtCents: 1000,
    totalVatCents: 0,
    totalTtcCents: 2850,
    currency: "EUR",
    createdAt: "2026-12-01T10:00:00.000Z",
    updatedAt: "2026-12-03T10:00:00.000Z",
    submittedAt: null,
    attestedAt: null,
    reviewedByUid: null,
    reviewedByDisplayName: null,
    reviewedAt: null,
    rejectionReason: null,
    reimbursement: null,
    statusHistory: [],
    advanceAllocations: [],
    netPayableCents: null,
    ...patch,
  };
}

describe("claim presentation", () => {
  it("detects a resubmitted claim", () => {
    expect(
      isExpenseClaimResubmitted(
        baseClaim({
          status: "submitted",
          statusHistory: [
            { status: "submitted", at: "2026-12-01T10:00:00.000Z", byUid: "u1" },
            { status: "rejected", at: "2026-12-02T10:00:00.000Z", byUid: "t1" },
            { status: "submitted", at: "2026-12-03T10:00:00.000Z", byUid: "u1" },
          ],
        })
      )
    ).toBe(true);
    expect(
      isExpenseClaimResubmitted(baseClaim({ status: "submitted" }))
    ).toBe(false);
  });

  it("builds next steps for the submitter list", () => {
    expect(expenseClaimNextStep(baseClaim({ status: "draft" }))).toMatch(
      /soumettez/
    );
    expect(
      expenseClaimNextStep(
        baseClaim({
          status: "rejected",
          rejectionReason: "Justificatif flou",
        })
      )
    ).toContain("Justificatif flou");
    expect(expenseClaimNextStep(baseClaim({ status: "reimbursed" }))).toBeNull();
    expect(
      expenseClaimNextStep(
        baseClaim({ status: "approved", netPayableCents: 0 })
      )
    ).toMatch(/soldée par avance/);
  });

  it("keeps refusal reason in the timeline after enriching history", () => {
    const timeline = buildExpenseClaimTimeline(
      baseClaim({
        status: "submitted",
        statusHistory: [
          {
            status: "submitted",
            at: "2026-12-01T10:00:00.000Z",
            byUid: "u1",
            byDisplayName: "Alice",
          },
          {
            status: "rejected",
            at: "2026-12-02T10:00:00.000Z",
            byUid: "t1",
            byDisplayName: "Trésorier",
            reason: "Justificatif illisible",
          },
          {
            status: "submitted",
            at: "2026-12-03T10:00:00.000Z",
            byUid: "u1",
            byDisplayName: "Alice",
          },
        ],
      })
    );
    expect(timeline.map((i) => i.title)).toEqual([
      "Soumise",
      "Refusée",
      "Resoumise",
    ]);
    expect(timeline[1]?.detail).toContain("Justificatif illisible");
  });

  it("summarizes the treasurer action queue", () => {
    const summary = summarizeExpenseActionQueue([
      baseClaim({ id: "1", status: "submitted", totalTtcCents: 1000 }),
      baseClaim({
        id: "2",
        status: "approved",
        totalTtcCents: 2500,
        netPayableCents: 1500,
      }),
      baseClaim({ id: "3", status: "submitted", totalTtcCents: 500 }),
    ]);
    expect(summary).toEqual({
      toValidateCount: 2,
      toValidateCents: 1500,
      toReimburseCount: 1,
      toReimburseCents: 1500,
    });
  });
});
