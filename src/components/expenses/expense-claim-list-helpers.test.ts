import { expenseClaimNextStep } from "@/lib/expenses/claim-presentation";
import type { ExpenseClaim } from "@/lib/expenses/types";
import {
  expenseClaimMetaLine,
  expenseClaimPrimaryActionLabel,
  formatExpenseDateFr,
  sortMyExpenseClaims,
} from "./expense-claim-list-helpers";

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
    totalTtcCents: 1000,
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

describe("expense claim list helpers", () => {
  it("formats dates in French", () => {
    expect(formatExpenseDateFr("2026-12-03T12:00:00.000Z")).toBe("03/12/2026");
  });

  it("labels primary actions by status", () => {
    expect(
      expenseClaimPrimaryActionLabel(baseClaim({ status: "draft" }))
    ).toBe("Continuer");
    expect(
      expenseClaimPrimaryActionLabel(baseClaim({ status: "rejected" }))
    ).toBe("Corriger");
    expect(
      expenseClaimPrimaryActionLabel(baseClaim({ status: "submitted" }))
    ).toBe("Consulter");
  });

  it("builds a readable meta line", () => {
    expect(expenseClaimMetaLine(baseClaim({ status: "draft" }))).toMatch(
      /Brouillon/
    );
    expect(
      expenseClaimMetaLine(
        baseClaim({
          status: "submitted",
          submittedAt: "2026-12-02T12:00:00.000Z",
        })
      )
    ).toBe("Soumise le 02/12/2026");
  });

  it("sorts rejected and drafts before submitted", () => {
    const sorted = sortMyExpenseClaims([
      baseClaim({ id: "s", status: "submitted", updatedAt: "2026-12-04T10:00:00.000Z" }),
      baseClaim({ id: "d", status: "draft", updatedAt: "2026-12-01T10:00:00.000Z" }),
      baseClaim({ id: "r", status: "rejected", updatedAt: "2026-12-02T10:00:00.000Z" }),
    ]);
    expect(sorted.map((c) => c.id)).toEqual(["r", "d", "s"]);
  });

  it("exposes a next step for actionable statuses", () => {
    expect(expenseClaimNextStep(baseClaim({ status: "approved" }))).toMatch(
      /remboursement/i
    );
  });
});
