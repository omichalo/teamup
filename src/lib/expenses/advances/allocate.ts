import type { ExpenseAdvance, ExpenseAdvanceAllocation } from "./types";

export type AdvanceAllocationPlan = {
  allocations: ExpenseAdvanceAllocation[];
  allocatedCents: number;
  netPayableCents: number;
  /** Reliquat sur les avances réellement imputées par cette note. */
  remainderCents: number;
  /** Solde encore ouvert après imputation, y compris les avances non touchées. */
  leftoverOpenCents: number;
};

function paidAtKey(advance: ExpenseAdvance): string {
  return advance.payout?.paidAt ?? advance.createdAt;
}

function paidHistoryAt(advance: ExpenseAdvance): string {
  for (let i = advance.statusHistory.length - 1; i >= 0; i -= 1) {
    const entry = advance.statusHistory[i];
    if (entry?.status === "paid") {
      return entry.at;
    }
  }
  return advance.createdAt;
}

function compareOpenPaidAdvances(a: ExpenseAdvance, b: ExpenseAdvance): number {
  const byPaidDate = paidAtKey(a).localeCompare(paidAtKey(b));
  if (byPaidDate !== 0) {
    return byPaidDate;
  }
  const byPaidAt = paidHistoryAt(a).localeCompare(paidHistoryAt(b));
  if (byPaidAt !== 0) {
    return byPaidAt;
  }
  const byCreated = a.createdAt.localeCompare(b.createdAt);
  if (byCreated !== 0) {
    return byCreated;
  }
  return a.id.localeCompare(b.id);
}

/** Avances versées avec solde, plus anciennes d’abord. */
export function listOpenPaidAdvances(
  advances: readonly ExpenseAdvance[]
): ExpenseAdvance[] {
  return advances
    .filter((a) => a.status === "paid" && a.remainingCents > 0)
    .slice()
    .sort(compareOpenPaidAdvances);
}

export function previewAdvanceAllocation(params: {
  claimTotalCents: number;
  advances: readonly ExpenseAdvance[];
}): AdvanceAllocationPlan {
  return allocateAdvancesFifo(params);
}

export function allocateAdvancesFifo(params: {
  claimTotalCents: number;
  advances: readonly ExpenseAdvance[];
}): AdvanceAllocationPlan {
  const open = listOpenPaidAdvances(params.advances);
  const allocations: ExpenseAdvanceAllocation[] = [];
  let remainingClaim = Math.max(0, params.claimTotalCents);
  let remainderOnAdvances = 0;

  for (const advance of open) {
    remainderOnAdvances += advance.remainingCents;
  }

  for (const advance of open) {
    if (remainingClaim <= 0) {
      break;
    }
    const take = Math.min(advance.remainingCents, remainingClaim);
    if (take <= 0) {
      continue;
    }
    allocations.push({ advanceId: advance.id, amountCents: take });
    remainingClaim -= take;
    remainderOnAdvances -= take;
  }

  const allocatedCents = params.claimTotalCents - remainingClaim;
  const allocatedIds = new Set(allocations.map((row) => row.advanceId));
  let remainderOnAllocated = 0;
  for (const advance of open) {
    if (!allocatedIds.has(advance.id)) {
      continue;
    }
    const taken =
      allocations.find((row) => row.advanceId === advance.id)?.amountCents ?? 0;
    const leftover = advance.remainingCents - taken;
    if (leftover > 0) {
      remainderOnAllocated += leftover;
    }
  }
  return {
    allocations,
    allocatedCents,
    netPayableCents: remainingClaim,
    remainderCents: remainderOnAllocated,
    leftoverOpenCents: remainderOnAdvances,
  };
}

export function applyAllocationToRemaining(
  remainingCents: number,
  allocatedCents: number
): number {
  const next = remainingCents - allocatedCents;
  if (next < 0) {
    throw new Error("Allocation supérieure au solde d’avance");
  }
  return next;
}
