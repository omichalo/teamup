import type { ExpenseAdvanceRemainderAction } from "@/lib/expenses/advances/types";
import type { ExpenseClaim, ExpensePayoutMethod } from "@/lib/expenses/types";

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

export async function fetchMyExpenseClaims(): Promise<ExpenseClaim[]> {
  const res = await fetch("/api/club/expenses?scope=mine", {
    credentials: "include",
  });
  const data = await parseJson(res);
  if (!res.ok) {
    throw new Error(errorMessage(data, "Chargement impossible"));
  }
  return (data as { claims: ExpenseClaim[] }).claims ?? [];
}

export async function fetchManagedExpenseClaims(
  query: string
): Promise<ExpenseClaim[]> {
  const res = await fetch(`/api/club/expenses?scope=manage&${query}`, {
    credentials: "include",
  });
  const data = await parseJson(res);
  if (!res.ok) {
    throw new Error(errorMessage(data, "Chargement impossible"));
  }
  return (data as { claims: ExpenseClaim[] }).claims ?? [];
}

export async function fetchExpenseClaim(id: string): Promise<ExpenseClaim> {
  const res = await fetch(`/api/club/expenses/${id}`, {
    credentials: "include",
  });
  const data = await parseJson(res);
  if (!res.ok) {
    throw new Error(errorMessage(data, "Note introuvable"));
  }
  return (data as { claim: ExpenseClaim }).claim;
}

export async function createExpenseClaim(
  body: unknown
): Promise<ExpenseClaim> {
  const res = await fetch("/api/club/expenses", {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await parseJson(res);
  if (!res.ok) {
    throw new Error(errorMessage(data, "Création impossible"));
  }
  return (data as { claim: ExpenseClaim }).claim;
}

export async function updateExpenseClaim(
  id: string,
  body: unknown
): Promise<ExpenseClaim> {
  const res = await fetch(`/api/club/expenses/${id}`, {
    method: "PATCH",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await parseJson(res);
  if (!res.ok) {
    throw new Error(errorMessage(data, "Enregistrement impossible"));
  }
  return (data as { claim: ExpenseClaim }).claim;
}

export async function submitExpenseClaim(id: string): Promise<ExpenseClaim> {
  const res = await fetch(`/api/club/expenses/${id}/submit`, {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ attested: true }),
  });
  const data = await parseJson(res);
  if (!res.ok) {
    throw new Error(errorMessage(data, "Soumission impossible"));
  }
  return (data as { claim: ExpenseClaim }).claim;
}

export async function deleteExpenseClaimDraft(id: string): Promise<void> {
  const res = await fetch(`/api/club/expenses/${id}`, {
    method: "DELETE",
    credentials: "include",
  });
  const data = await parseJson(res);
  if (!res.ok) {
    throw new Error(errorMessage(data, "Suppression impossible"));
  }
}

export async function approveExpenseClaim(
  id: string,
  body: { remainderAction?: ExpenseAdvanceRemainderAction } = {}
): Promise<ExpenseClaim> {
  const res = await fetch(`/api/club/expenses/${id}/approve`, {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await parseJson(res);
  if (!res.ok) {
    throw new Error(errorMessage(data, "Validation impossible"));
  }
  return (data as { claim: ExpenseClaim }).claim;
}

export async function rejectExpenseClaim(
  id: string,
  reason: string
): Promise<ExpenseClaim> {
  const res = await fetch(`/api/club/expenses/${id}/reject`, {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ reason }),
  });
  const data = await parseJson(res);
  if (!res.ok) {
    throw new Error(errorMessage(data, "Refus impossible"));
  }
  return (data as { claim: ExpenseClaim }).claim;
}

export async function markExpenseReimbursed(
  id: string,
  body: {
    method: ExpensePayoutMethod;
    paidAt: string;
    reference: string | null;
  }
): Promise<ExpenseClaim> {
  const res = await fetch(`/api/club/expenses/${id}/mark-reimbursed`, {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await parseJson(res);
  if (!res.ok) {
    throw new Error(errorMessage(data, "Marquage impossible"));
  }
  return (data as { claim: ExpenseClaim }).claim;
}

export async function uploadExpenseAttachment(params: {
  claimId: string;
  file: File;
  lineId?: string;
}): Promise<ExpenseClaim> {
  const form = new FormData();
  form.append("file", params.file);
  if (params.lineId) {
    form.append("lineId", params.lineId);
  }
  const res = await fetch(`/api/club/expenses/${params.claimId}/attachments`, {
    method: "POST",
    credentials: "include",
    body: form,
  });
  const data = await parseJson(res);
  if (!res.ok) {
    throw new Error(errorMessage(data, "Téléversement impossible"));
  }
  return (data as { claim: ExpenseClaim }).claim;
}

export async function deleteExpenseAttachment(params: {
  claimId: string;
  attachmentId: string;
}): Promise<ExpenseClaim> {
  const res = await fetch(`/api/club/expenses/${params.claimId}/attachments`, {
    method: "DELETE",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ attachmentId: params.attachmentId }),
  });
  const data = await parseJson(res);
  if (!res.ok) {
    throw new Error(errorMessage(data, "Suppression du justificatif impossible"));
  }
  return (data as { claim: ExpenseClaim }).claim;
}

export function expenseAttachmentUrl(
  claimId: string,
  attachmentId: string,
  disposition: "inline" | "attachment" = "inline"
): string {
  const params = new URLSearchParams({
    attachmentId,
    disposition,
  });
  return `/api/club/expenses/${claimId}/attachments?${params.toString()}`;
}

export function expensePdfUrl(
  claimId: string,
  disposition: "inline" | "attachment" = "inline"
): string {
  return `/api/club/expenses/${claimId}/pdf?disposition=${disposition}`;
}

export function expenseExportUrl(query: string): string {
  return `/api/club/expenses/export?${query}`;
}
