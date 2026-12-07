import { canTransitionExpenseStatus, expenseStatusLabel } from "./status";

describe("expense status machine", () => {
  it("allows the happy path", () => {
    expect(canTransitionExpenseStatus("draft", "submitted")).toBe(true);
    expect(canTransitionExpenseStatus("submitted", "approved")).toBe(true);
    expect(canTransitionExpenseStatus("approved", "reimbursed")).toBe(true);
  });

  it("allows reject then correct and resubmit", () => {
    expect(canTransitionExpenseStatus("submitted", "rejected")).toBe(true);
    expect(canTransitionExpenseStatus("rejected", "draft")).toBe(true);
    expect(canTransitionExpenseStatus("rejected", "submitted")).toBe(true);
  });

  it("blocks illegal transitions", () => {
    expect(canTransitionExpenseStatus("draft", "approved")).toBe(false);
    expect(canTransitionExpenseStatus("reimbursed", "draft")).toBe(false);
  });

  it("labels statuses in French", () => {
    expect(expenseStatusLabel("submitted")).toBe("Soumise");
    expect(expenseStatusLabel("reimbursed")).toBe("Remboursée");
  });
});
