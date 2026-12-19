import {
  canTransitionExpenseAdvanceStatus,
  expenseAdvanceStatusLabel,
} from "./status";

describe("expense advance status", () => {
  it("autorise le parcours nominal", () => {
    expect(canTransitionExpenseAdvanceStatus("requested", "approved")).toBe(
      true
    );
    expect(canTransitionExpenseAdvanceStatus("approved", "paid")).toBe(true);
    expect(canTransitionExpenseAdvanceStatus("paid", "due")).toBe(true);
    expect(canTransitionExpenseAdvanceStatus("due", "settled")).toBe(true);
    expect(canTransitionExpenseAdvanceStatus("due", "paid")).toBe(true);
    expect(canTransitionExpenseAdvanceStatus("paid", "settled")).toBe(true);
  });

  it("refuse un retour arrière", () => {
    expect(canTransitionExpenseAdvanceStatus("paid", "requested")).toBe(false);
    expect(expenseAdvanceStatusLabel("due")).toBe("À rendre");
  });
});
