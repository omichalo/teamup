import type {
  ExpenseAdvance,
  ExpenseAdvanceAllocation,
  ExpenseAdvanceRemainderAction,
} from "@/lib/expenses/advances/types";
import type { ExpensePayoutMethod } from "@/lib/expenses/types";

export type ExpenseAdvancePreview = {
  openAdvanceCents: number;
  allocatedCents: number;
  netPayableCents: number;
  remainderCents: number;
  leftoverOpenCents: number;
  pendingSubmittedCount: number;
  allocations: ExpenseAdvanceAllocation[];
  frozen: boolean;
};

export type ExpenseBeneficiaryHit = {
  uid: string;
  displayName: string;
  email: string | null;
};

async function parseJson(res: Response): Promise<unknown> {
  try {
    return await res.json();
  } catch {
    return null;
  }
}

function errorMessage(data: unknown, fallback: string): string {
  if (
    data &&
    typeof data === "object" &&
    typeof (data as { error?: unknown }).error === "string"
  ) {
    return (data as { error: string }).error;
  }
  return fallback;
}

export function parseEuroInputToCents(raw: string): number | null {
  const normalized = raw.trim().replace(/\s/g, "").replace(",", ".");
  const value = Number.parseFloat(normalized);
  if (!Number.isFinite(value) || value <= 0) {
    return null;
  }
  return Math.round(value * 100);
}

function emptyPreview(): ExpenseAdvancePreview {
  return {
    openAdvanceCents: 0,
    allocatedCents: 0,
    netPayableCents: 0,
    remainderCents: 0,
    leftoverOpenCents: 0,
    pendingSubmittedCount: 0,
    allocations: [],
    frozen: false,
  };
}

function asPreview(data: unknown): ExpenseAdvancePreview {
  if (!data || typeof data !== "object") {
    return emptyPreview();
  }
  const row = data as Partial<ExpenseAdvancePreview>;
  return {
    openAdvanceCents: row.openAdvanceCents ?? 0,
    allocatedCents: row.allocatedCents ?? 0,
    netPayableCents: row.netPayableCents ?? 0,
    remainderCents: row.remainderCents ?? 0,
    leftoverOpenCents: row.leftoverOpenCents ?? row.remainderCents ?? 0,
    pendingSubmittedCount: row.pendingSubmittedCount ?? 0,
    allocations: Array.isArray(row.allocations) ? row.allocations : [],
    frozen: Boolean(row.frozen),
  };
}

export async function fetchMyExpenseAdvances(): Promise<ExpenseAdvance[]> {
  const res = await fetch("/api/club/expenses/advances?scope=mine", {
    credentials: "include",
  });
  const data = await parseJson(res);
  if (!res.ok) {
    throw new Error(errorMessage(data, "Chargement des avances impossible"));
  }
  return (data as { advances: ExpenseAdvance[] }).advances ?? [];
}

export async function fetchManagedExpenseAdvances(): Promise<ExpenseAdvance[]> {
  const res = await fetch("/api/club/expenses/advances?scope=manage", {
    credentials: "include",
  });
  const data = await parseJson(res);
  if (!res.ok) {
    throw new Error(errorMessage(data, "Chargement des avances impossible"));
  }
  return (data as { advances: ExpenseAdvance[] }).advances ?? [];
}

export async function requestExpenseAdvance(body: {
  amountCents: number;
  purpose: string;
  beneficiaryDisplayName: string;
}): Promise<ExpenseAdvance> {
  const res = await fetch("/api/club/expenses/advances", {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await parseJson(res);
  if (!res.ok) {
    throw new Error(errorMessage(data, "Demande d’avance impossible"));
  }
  return (data as { advance: ExpenseAdvance }).advance;
}

export async function createManagedExpenseAdvance(body: {
  amountCents: number;
  purpose: string;
  beneficiaryDisplayName: string;
  beneficiaryUid: string;
}): Promise<ExpenseAdvance> {
  const res = await fetch("/api/club/expenses/advances", {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await parseJson(res);
  if (!res.ok) {
    throw new Error(errorMessage(data, "Création d’avance impossible"));
  }
  return (data as { advance: ExpenseAdvance }).advance;
}

async function postAdvanceAction(
  id: string,
  action: string,
  body: unknown,
  fallback: string
): Promise<ExpenseAdvance> {
  const res = await fetch(`/api/club/expenses/advances/${id}/${action}`, {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body ?? {}),
  });
  const data = await parseJson(res);
  if (!res.ok) {
    throw new Error(errorMessage(data, fallback));
  }
  return (data as { advance: ExpenseAdvance }).advance;
}

export function approveExpenseAdvance(id: string): Promise<ExpenseAdvance> {
  return postAdvanceAction(id, "approve", {}, "Validation impossible");
}

export function rejectExpenseAdvance(
  id: string,
  reason: string
): Promise<ExpenseAdvance> {
  return postAdvanceAction(id, "reject", { reason }, "Refus impossible");
}

export function markExpenseAdvancePaid(
  id: string,
  body: {
    method: ExpensePayoutMethod;
    paidAt: string;
    reference: string | null;
  }
): Promise<ExpenseAdvance> {
  return postAdvanceAction(id, "mark-paid", body, "Versement impossible");
}

export function markExpenseAdvanceDue(id: string): Promise<ExpenseAdvance> {
  return postAdvanceAction(id, "mark-due", {}, "Demande de reliquat impossible");
}

export function reopenExpenseAdvance(id: string): Promise<ExpenseAdvance> {
  return postAdvanceAction(id, "reopen", {}, "Réouverture impossible");
}

export function markExpenseAdvanceRepaid(
  id: string,
  body: {
    method: ExpensePayoutMethod;
    paidAt: string;
    reference: string | null;
  }
): Promise<ExpenseAdvance> {
  return postAdvanceAction(id, "mark-repaid", body, "Encaissement impossible");
}

export async function searchExpenseBeneficiaries(
  q: string
): Promise<ExpenseBeneficiaryHit[]> {
  const params = new URLSearchParams({ q });
  const res = await fetch(
    `/api/club/expenses/beneficiaries?${params.toString()}`,
    { credentials: "include" }
  );
  const data = await parseJson(res);
  if (!res.ok) {
    throw new Error(errorMessage(data, "Recherche impossible"));
  }
  return (data as { beneficiaries: ExpenseBeneficiaryHit[] }).beneficiaries ?? [];
}

export async function fetchMyAdvancePreview(
  totalTtcCents: number,
  excludeClaimId?: string
): Promise<ExpenseAdvancePreview> {
  const params = new URLSearchParams({
    totalTtcCents: String(totalTtcCents),
  });
  if (excludeClaimId) {
    params.set("excludeClaimId", excludeClaimId);
  }
  const res = await fetch(
    `/api/club/expenses/advance-preview?${params.toString()}`,
    { credentials: "include" }
  );
  const data = await parseJson(res);
  if (!res.ok) {
    throw new Error(errorMessage(data, "Aperçu d’avance impossible"));
  }
  return asPreview(data);
}

export async function fetchClaimAdvancePreview(
  claimId: string
): Promise<ExpenseAdvancePreview> {
  const res = await fetch(`/api/club/expenses/${claimId}/advance-preview`, {
    credentials: "include",
  });
  const data = await parseJson(res);
  if (!res.ok) {
    throw new Error(errorMessage(data, "Aperçu d’avance impossible"));
  }
  return asPreview(data);
}

export type { ExpenseAdvanceRemainderAction };
