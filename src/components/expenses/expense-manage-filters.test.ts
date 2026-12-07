import {
  buildExpenseManageQuery,
  EXPENSE_ACTION_QUEUE_STATUS,
  INITIAL_EXPENSE_MANAGE_FILTERS,
  type ExpenseManageFilterState,
} from "./ExpenseManageFilters";

const base: ExpenseManageFilterState = {
  ...INITIAL_EXPENSE_MANAGE_FILTERS,
  q: "papier",
  category: "materiel",
  payoutMethod: "transfer",
  from: "2026-01-01",
  to: "2026-12-31",
};

describe("expense manage default queue", () => {
  it("defaults to notes needing treasurer action", () => {
    expect(INITIAL_EXPENSE_MANAGE_FILTERS.statusFilter).toBe(
      EXPENSE_ACTION_QUEUE_STATUS
    );
    expect(EXPENSE_ACTION_QUEUE_STATUS).toBe("submitted,approved");
  });
});

describe("buildExpenseManageQuery", () => {
  it("includes the action-queue status and annex filters", () => {
    const query = buildExpenseManageQuery(base);
    expect(query).toContain("status=submitted%2Capproved");
    expect(query).toContain("q=papier");
    expect(query).toContain("category=materiel");
    expect(query).toContain("from=2026-01-01");
  });

  it("omits status when viewing full history", () => {
    const query = buildExpenseManageQuery({ ...base, statusFilter: "" });
    expect(query).not.toContain("status=");
    expect(query).toContain("q=papier");
  });
});
