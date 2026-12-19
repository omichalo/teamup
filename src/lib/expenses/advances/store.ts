import type { Firestore, Query } from "firebase-admin/firestore";
import { FieldValue } from "firebase-admin/firestore";
import { EXPENSE_ADVANCES_COLLECTION } from "./constants";
import type {
  ExpenseAdvance,
  ExpenseAdvanceHistoryEntry,
  ExpenseAdvancePayout,
  ExpenseAdvanceStatus,
} from "./types";
import type { ExpensePayoutMethod } from "@/lib/expenses/types";

type DocData = Record<string, unknown>;

function readString(data: DocData, key: string): string {
  const value = data[key];
  return typeof value === "string" ? value : "";
}

function readNullableString(data: DocData, key: string): string | null {
  const value = data[key];
  return typeof value === "string" && value.length > 0 ? value : null;
}

function readNumber(data: DocData, key: string): number {
  const value = data[key];
  return typeof value === "number" && Number.isFinite(value) ? value : 0;
}

function mapHistory(raw: unknown): ExpenseAdvanceHistoryEntry | null {
  if (!raw || typeof raw !== "object") {
    return null;
  }
  const data = raw as Record<string, unknown>;
  if (
    typeof data.status !== "string" ||
    typeof data.at !== "string" ||
    typeof data.byUid !== "string"
  ) {
    return null;
  }
  return {
    status: data.status as ExpenseAdvanceStatus,
    at: data.at,
    byUid: data.byUid,
    byDisplayName:
      typeof data.byDisplayName === "string" ? data.byDisplayName : null,
    reason: typeof data.reason === "string" ? data.reason : null,
  };
}

function mapPayout(raw: unknown): ExpenseAdvancePayout | null {
  if (!raw || typeof raw !== "object") {
    return null;
  }
  const data = raw as Record<string, unknown>;
  if (
    typeof data.method !== "string" ||
    typeof data.paidAt !== "string" ||
    typeof data.markedByUid !== "string" ||
    typeof data.markedByDisplayName !== "string"
  ) {
    return null;
  }
  return {
    method: data.method as ExpensePayoutMethod,
    paidAt: data.paidAt,
    reference: typeof data.reference === "string" ? data.reference : null,
    markedByUid: data.markedByUid,
    markedByDisplayName: data.markedByDisplayName,
  };
}

export function mapExpenseAdvanceDoc(id: string, data: DocData): ExpenseAdvance {
  const statusHistory = Array.isArray(data.statusHistory)
    ? data.statusHistory
        .map(mapHistory)
        .filter((h): h is ExpenseAdvanceHistoryEntry => h !== null)
    : [];
  return {
    id,
    beneficiaryUid: readString(data, "beneficiaryUid"),
    beneficiaryDisplayName: readString(data, "beneficiaryDisplayName"),
    beneficiaryEmail: readNullableString(data, "beneficiaryEmail"),
    requestedByUid: readString(data, "requestedByUid"),
    amountCents: readNumber(data, "amountCents"),
    remainingCents: readNumber(data, "remainingCents"),
    purpose: readString(data, "purpose"),
    status: (readString(data, "status") || "requested") as ExpenseAdvanceStatus,
    currency: "EUR",
    createdAt: readString(data, "createdAt"),
    updatedAt: readString(data, "updatedAt"),
    reviewedByUid: readNullableString(data, "reviewedByUid"),
    reviewedByDisplayName: readNullableString(data, "reviewedByDisplayName"),
    reviewedAt: readNullableString(data, "reviewedAt"),
    rejectionReason: readNullableString(data, "rejectionReason"),
    payout: mapPayout(data.payout),
    dueAt: readNullableString(data, "dueAt"),
    repaidAt: readNullableString(data, "repaidAt"),
    repaidCents: readNumber(data, "repaidCents"),
    repayment: mapPayout(data.repayment),
    statusHistory,
  };
}

export class ExpenseAdvanceConflictError extends Error {
  constructor(message = "Conflit de statut : l’avance a déjà évolué") {
    super(message);
    this.name = "ExpenseAdvanceConflictError";
  }
}

export async function createExpenseAdvance(params: {
  db: Firestore;
  beneficiaryUid: string;
  beneficiaryDisplayName: string;
  beneficiaryEmail: string | null;
  requestedByUid: string;
  amountCents: number;
  purpose: string;
  status: Extract<ExpenseAdvanceStatus, "requested" | "approved">;
  actorUid: string;
  actorDisplayName: string | null;
}): Promise<ExpenseAdvance> {
  const now = new Date().toISOString();
  const ref = params.db.collection(EXPENSE_ADVANCES_COLLECTION).doc();
  const payload = {
    beneficiaryUid: params.beneficiaryUid,
    beneficiaryDisplayName: params.beneficiaryDisplayName.trim(),
    beneficiaryEmail: params.beneficiaryEmail,
    requestedByUid: params.requestedByUid,
    amountCents: params.amountCents,
    remainingCents: params.amountCents,
    purpose: params.purpose.trim(),
    status: params.status,
    currency: "EUR" as const,
    createdAt: now,
    updatedAt: now,
    reviewedByUid: params.status === "approved" ? params.actorUid : null,
    reviewedByDisplayName:
      params.status === "approved" ? params.actorDisplayName : null,
    reviewedAt: params.status === "approved" ? now : null,
    rejectionReason: null,
    payout: null,
    dueAt: null,
    repaidAt: null,
    repaidCents: 0,
    repayment: null,
    statusHistory: [
      {
        status: params.status,
        at: now,
        byUid: params.actorUid,
        byDisplayName: params.actorDisplayName,
      },
    ] satisfies ExpenseAdvanceHistoryEntry[],
  };
  await ref.set(payload);
  return mapExpenseAdvanceDoc(ref.id, payload);
}

export async function getExpenseAdvance(
  db: Firestore,
  id: string
): Promise<ExpenseAdvance | null> {
  const snap = await db.collection(EXPENSE_ADVANCES_COLLECTION).doc(id).get();
  if (!snap.exists) {
    return null;
  }
  return mapExpenseAdvanceDoc(snap.id, snap.data() ?? {});
}

export async function listExpenseAdvances(
  db: Firestore,
  filters: {
    beneficiaryUid?: string;
    statuses?: ExpenseAdvanceStatus[];
  }
): Promise<ExpenseAdvance[]> {
  let query: Query = db.collection(EXPENSE_ADVANCES_COLLECTION);
  if (filters.beneficiaryUid) {
    query = query.where("beneficiaryUid", "==", filters.beneficiaryUid);
  } else if (filters.statuses && filters.statuses.length === 1) {
    query = query.where("status", "==", filters.statuses[0]);
  }
  query = query.limit(200);
  const snap = await query.get();
  let advances = snap.docs.map((doc) =>
    mapExpenseAdvanceDoc(doc.id, (doc.data() ?? {}) as Record<string, unknown>)
  );
  if (filters.statuses && filters.statuses.length > 0) {
    const allowed = new Set(filters.statuses);
    advances = advances.filter((a) => allowed.has(a.status));
  }
  advances.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  return advances;
}

export async function transitionExpenseAdvance(params: {
  db: Firestore;
  advanceId: string;
  expectedStatus: ExpenseAdvanceStatus;
  patch: Record<string, unknown>;
  historyEntry: ExpenseAdvanceHistoryEntry;
}): Promise<ExpenseAdvance> {
  const ref = params.db
    .collection(EXPENSE_ADVANCES_COLLECTION)
    .doc(params.advanceId);

  await params.db.runTransaction(async (tx) => {
    const snap = await tx.get(ref);
    if (!snap.exists) {
      throw new Error("Avance introuvable");
    }
    if (snap.get("status") !== params.expectedStatus) {
      throw new ExpenseAdvanceConflictError();
    }
    tx.update(ref, {
      ...params.patch,
      updatedAt: new Date().toISOString(),
      statusHistory: FieldValue.arrayUnion(params.historyEntry),
    });
  });

  const updated = await getExpenseAdvance(params.db, params.advanceId);
  if (!updated) {
    throw new Error("Avance introuvable après transition");
  }
  return updated;
}
