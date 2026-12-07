import type { ExpenseCategory, ExpenseClaim, ExpensePayoutMethod } from "./types";

export type ExpenseClientFilters = {
  q?: string | undefined;
  category?: ExpenseCategory | undefined;
  payoutMethod?: ExpensePayoutMethod | undefined;
  minTtcCents?: number | undefined;
  maxTtcCents?: number | undefined;
  from?: string | undefined;
  to?: string | undefined;
};

export function applyExpenseClientFilters(
  claims: ExpenseClaim[],
  filters: ExpenseClientFilters
): ExpenseClaim[] {
  const q = filters.q?.trim().toLowerCase();
  return claims.filter((claim) => {
    if (q) {
      const haystack = [
        claim.submitterDisplayName,
        claim.submitterEmail ?? "",
        claim.mission,
        claim.location,
        claim.id,
      ]
        .join(" ")
        .toLowerCase();
      if (!haystack.includes(q)) {
        return false;
      }
    }
    if (filters.category) {
      if (!claim.lines.some((line) => line.category === filters.category)) {
        return false;
      }
    }
    if (filters.payoutMethod && claim.payoutMethodPreferred !== filters.payoutMethod) {
      return false;
    }
    if (
      typeof filters.minTtcCents === "number" &&
      claim.totalTtcCents < filters.minTtcCents
    ) {
      return false;
    }
    if (
      typeof filters.maxTtcCents === "number" &&
      claim.totalTtcCents > filters.maxTtcCents
    ) {
      return false;
    }
    if (filters.from || filters.to) {
      const anchor = (claim.submittedAt ?? claim.createdAt).slice(0, 10);
      if (filters.from && anchor < filters.from) {
        return false;
      }
      if (filters.to && anchor > filters.to) {
        return false;
      }
    }
    return true;
  });
}
