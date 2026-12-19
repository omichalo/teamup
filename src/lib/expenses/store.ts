import { randomUUID } from "crypto";
import type { Firestore, Query } from "firebase-admin/firestore";
import { FieldValue } from "firebase-admin/firestore";
import { sumLineTotals } from "./amounts";
import { isUsableCivilName } from "./civil-name";
import { EXPENSE_CLAIMS_COLLECTION } from "./constants";
import type { ExpenseClaimWriteInput } from "./schema";
import type {
  ExpenseAttachment,
  ExpenseClaim,
  ExpenseLine,
  ExpensePayoutMethod,
  ExpenseReimbursement,
  ExpenseStatus,
  ExpenseStatusHistoryEntry,
} from "./types";
import { deleteExpenseAttachmentObject } from "./upload-attachment";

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

function mapAttachment(raw: unknown): ExpenseAttachment | null {
  if (!raw || typeof raw !== "object") {
    return null;
  }
  const data = raw as Record<string, unknown>;
  if (
    typeof data.id !== "string" ||
    typeof data.storagePath !== "string" ||
    typeof data.mimeType !== "string" ||
    typeof data.sizeBytes !== "number" ||
    typeof data.fileName !== "string" ||
    typeof data.uploadedByUid !== "string" ||
    typeof data.createdAt !== "string"
  ) {
    return null;
  }
  return {
    id: data.id,
    storagePath: data.storagePath,
    mimeType: data.mimeType,
    sizeBytes: data.sizeBytes,
    fileName: data.fileName,
    uploadedByUid: data.uploadedByUid,
    createdAt: data.createdAt,
  };
}

function mapLine(raw: unknown): ExpenseLine | null {
  if (!raw || typeof raw !== "object") {
    return null;
  }
  const data = raw as Record<string, unknown>;
  if (
    typeof data.id !== "string" ||
    typeof data.spentOn !== "string" ||
    typeof data.category !== "string" ||
    typeof data.label !== "string"
  ) {
    return null;
  }
  const attachmentIds = Array.isArray(data.attachmentIds)
    ? data.attachmentIds.filter((id): id is string => typeof id === "string")
    : [];
  return {
    id: data.id,
    spentOn: data.spentOn,
    category: data.category as ExpenseLine["category"],
    label: data.label,
    amountHtCents: typeof data.amountHtCents === "number" ? data.amountHtCents : 0,
    vatCents: typeof data.vatCents === "number" ? data.vatCents : 0,
    amountTtcCents:
      typeof data.amountTtcCents === "number" ? data.amountTtcCents : 0,
    attachmentIds,
  };
}

function mapHistory(raw: unknown): ExpenseStatusHistoryEntry | null {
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
    status: data.status as ExpenseStatus,
    at: data.at,
    byUid: data.byUid,
    byDisplayName:
      typeof data.byDisplayName === "string" ? data.byDisplayName : null,
    reason: typeof data.reason === "string" ? data.reason : null,
  };
}

function mapReimbursement(raw: unknown): ExpenseReimbursement | null {
  if (!raw || typeof raw !== "object") {
    return null;
  }
  const data = raw as Record<string, unknown>;
  if (
    typeof data.method !== "string" ||
    typeof data.paidAt !== "string" ||
    typeof data.markedByUid !== "string" ||
    typeof data.markedByDisplayName !== "string" ||
    typeof data.amountTtcCents !== "number" ||
    typeof data.amountInWords !== "string"
  ) {
    return null;
  }
  return {
    method: data.method as ExpensePayoutMethod,
    paidAt: data.paidAt,
    reference: typeof data.reference === "string" ? data.reference : null,
    markedByUid: data.markedByUid,
    markedByDisplayName: data.markedByDisplayName,
    amountTtcCents: data.amountTtcCents,
    amountInWords: data.amountInWords,
  };
}

export function mapExpenseClaimDoc(id: string, data: DocData): ExpenseClaim {
  const lines = Array.isArray(data.lines)
    ? data.lines.map(mapLine).filter((l): l is ExpenseLine => l !== null)
    : [];
  const attachments = Array.isArray(data.attachments)
    ? data.attachments
        .map(mapAttachment)
        .filter((a): a is ExpenseAttachment => a !== null)
    : [];
  const statusHistory = Array.isArray(data.statusHistory)
    ? data.statusHistory
        .map(mapHistory)
        .filter((h): h is ExpenseStatusHistoryEntry => h !== null)
    : [];

  return {
    id,
    createdByUid: readString(data, "createdByUid"),
    submitterDisplayName: readString(data, "submitterDisplayName"),
    submitterEmail: readNullableString(data, "submitterEmail"),
    mission: readString(data, "mission"),
    location: readString(data, "location"),
    payoutMethodPreferred: (readString(data, "payoutMethodPreferred") ||
      "transfer") as ExpensePayoutMethod,
    payoutNote: readNullableString(data, "payoutNote"),
    status: (readString(data, "status") || "draft") as ExpenseStatus,
    lines,
    attachments,
    totalHtCents: readNumber(data, "totalHtCents"),
    totalVatCents: readNumber(data, "totalVatCents"),
    totalTtcCents: readNumber(data, "totalTtcCents"),
    currency: "EUR",
    createdAt: readString(data, "createdAt"),
    updatedAt: readString(data, "updatedAt"),
    submittedAt: readNullableString(data, "submittedAt"),
    attestedAt: readNullableString(data, "attestedAt"),
    reviewedByUid: readNullableString(data, "reviewedByUid"),
    reviewedByDisplayName: readNullableString(data, "reviewedByDisplayName"),
    reviewedAt: readNullableString(data, "reviewedAt"),
    rejectionReason: readNullableString(data, "rejectionReason"),
    reimbursement: mapReimbursement(data.reimbursement),
    statusHistory,
    advanceAllocations: Array.isArray(data.advanceAllocations)
      ? data.advanceAllocations.flatMap((raw) => {
          if (!raw || typeof raw !== "object") {
            return [];
          }
          const item = raw as Record<string, unknown>;
          if (
            typeof item.advanceId !== "string" ||
            typeof item.amountCents !== "number"
          ) {
            return [];
          }
          return [{ advanceId: item.advanceId, amountCents: item.amountCents }];
        })
      : [],
    netPayableCents:
      typeof data.netPayableCents === "number" ? data.netPayableCents : null,
  };
}

function buildLines(input: ExpenseClaimWriteInput["lines"]): ExpenseLine[] {
  return input.map((line) => ({
    id: line.id && line.id.length > 0 ? line.id : randomUUID(),
    spentOn: line.spentOn,
    category: line.category,
    label: line.label.trim(),
    amountHtCents: line.amountHtCents,
    vatCents: line.vatCents,
    amountTtcCents: line.amountTtcCents,
    attachmentIds: line.attachmentIds,
  }));
}

export async function createExpenseClaim(params: {
  db: Firestore;
  uid: string;
  email: string | null;
  input: ExpenseClaimWriteInput;
}): Promise<ExpenseClaim> {
  const now = new Date().toISOString();
  const lines = buildLines(params.input.lines);
  const totals = sumLineTotals(lines);
  const ref = params.db.collection(EXPENSE_CLAIMS_COLLECTION).doc();
  const payload = {
    createdByUid: params.uid,
    submitterDisplayName: params.input.submitterDisplayName.trim(),
    submitterEmail: params.email,
    mission: params.input.mission.trim(),
    location: params.input.location.trim(),
    payoutMethodPreferred: params.input.payoutMethodPreferred,
    payoutNote: params.input.payoutNote ?? null,
    status: "draft" as const,
    lines,
    attachments: [] as ExpenseAttachment[],
    ...totals,
    currency: "EUR",
    createdAt: now,
    updatedAt: now,
    submittedAt: null,
    attestedAt: null,
    reviewedByUid: null,
    reviewedByDisplayName: null,
    reviewedAt: null,
    rejectionReason: null,
    reimbursement: null,
    advanceAllocations: [],
    netPayableCents: null,
    statusHistory: [
      { status: "draft", at: now, byUid: params.uid },
    ] satisfies ExpenseStatusHistoryEntry[],
  };
  await ref.set(payload);
  return mapExpenseClaimDoc(ref.id, payload);
}

export async function getExpenseClaim(
  db: Firestore,
  id: string
): Promise<ExpenseClaim | null> {
  const snap = await db.collection(EXPENSE_CLAIMS_COLLECTION).doc(id).get();
  if (!snap.exists) {
    return null;
  }
  return mapExpenseClaimDoc(snap.id, snap.data() ?? {});
}

export async function updateExpenseClaimDraft(params: {
  db: Firestore;
  claim: ExpenseClaim;
  input: ExpenseClaimWriteInput;
}): Promise<ExpenseClaim> {
  const now = new Date().toISOString();
  const lines = buildLines(params.input.lines);
  const totals = sumLineTotals(lines);
  const existingIds = new Set(params.claim.attachments.map((a) => a.id));
  const usedIds = new Set(lines.flatMap((l) => l.attachmentIds));
  for (const id of usedIds) {
    if (!existingIds.has(id)) {
      throw new Error("Pièce jointe inconnue sur une ligne");
    }
  }
  const attachments = params.claim.attachments.filter((a) => usedIds.has(a.id));
  const removedAttachments = params.claim.attachments.filter(
    (a) => !usedIds.has(a.id)
  );

  // On conserve le statut « rejected » pendant la correction : le passage
  // à « submitted » (ou « draft ») se fait via les transitions explicites.
  const patch: Record<string, unknown> = {
    submitterDisplayName: params.input.submitterDisplayName.trim(),
    mission: params.input.mission.trim(),
    location: params.input.location.trim(),
    payoutMethodPreferred: params.input.payoutMethodPreferred,
    payoutNote: params.input.payoutNote ?? null,
    lines,
    attachments,
    ...totals,
    updatedAt: now,
  };

  await params.db
    .collection(EXPENSE_CLAIMS_COLLECTION)
    .doc(params.claim.id)
    .update(patch);

  if (removedAttachments.length > 0) {
    await Promise.all(
      removedAttachments.map((att) => {
        if (!att.storagePath) {
          return Promise.resolve();
        }
        return deleteExpenseAttachmentObject(att.storagePath);
      })
    );
  }

  const updated = await getExpenseClaim(params.db, params.claim.id);
  if (!updated) {
    throw new Error("Note introuvable après mise à jour");
  }
  return updated;
}

export async function addExpenseAttachment(params: {
  db: Firestore;
  claimId: string;
  attachment: ExpenseAttachment;
}): Promise<ExpenseClaim> {
  await params.db
    .collection(EXPENSE_CLAIMS_COLLECTION)
    .doc(params.claimId)
    .update({
      attachments: FieldValue.arrayUnion(params.attachment),
      updatedAt: new Date().toISOString(),
    });
  const updated = await getExpenseClaim(params.db, params.claimId);
  if (!updated) {
    throw new Error("Note introuvable après ajout de pièce");
  }
  return updated;
}

export async function removeExpenseAttachment(params: {
  db: Firestore;
  claim: ExpenseClaim;
  attachmentId: string;
}): Promise<ExpenseClaim> {
  const attachments = params.claim.attachments.filter(
    (a) => a.id !== params.attachmentId
  );
  const lines = params.claim.lines.map((line) => ({
    ...line,
    attachmentIds: line.attachmentIds.filter((id) => id !== params.attachmentId),
  }));
  await params.db
    .collection(EXPENSE_CLAIMS_COLLECTION)
    .doc(params.claim.id)
    .update({
      attachments,
      lines,
      updatedAt: new Date().toISOString(),
    });
  const updated = await getExpenseClaim(params.db, params.claim.id);
  if (!updated) {
    throw new Error("Note introuvable après suppression de pièce");
  }
  return updated;
}

/** Suppression définitive d'un brouillon (et de ses pièces Storage). */
export async function deleteExpenseClaimDraft(params: {
  db: Firestore;
  claim: ExpenseClaim;
}): Promise<void> {
  if (params.claim.status !== "draft") {
    throw new Error("Seuls les brouillons peuvent être supprimés");
  }
  await Promise.all(
    params.claim.attachments.map((att) => {
      if (!att.storagePath) {
        return Promise.resolve();
      }
      return deleteExpenseAttachmentObject(att.storagePath);
    })
  );
  await params.db
    .collection(EXPENSE_CLAIMS_COLLECTION)
    .doc(params.claim.id)
    .delete();
}

export class ExpenseTransitionConflictError extends Error {
  constructor(message = "Conflit de statut : la note a déjà évolué") {
    super(message);
    this.name = "ExpenseTransitionConflictError";
  }
}

/**
 * Transition de statut atomique : re-lit le statut dans une transaction
 * et refuse si `expectedStatus` ne correspond plus.
 */
export async function transitionExpenseClaim(params: {
  db: Firestore;
  claimId: string;
  expectedStatus: ExpenseStatus;
  patch: Record<string, unknown>;
  historyEntry: ExpenseStatusHistoryEntry;
}): Promise<ExpenseClaim> {
  const ref = params.db.collection(EXPENSE_CLAIMS_COLLECTION).doc(params.claimId);

  await params.db.runTransaction(async (tx) => {
    const snap = await tx.get(ref);
    if (!snap.exists) {
      throw new Error("Note introuvable");
    }
    const currentStatus = snap.get("status");
    if (currentStatus !== params.expectedStatus) {
      throw new ExpenseTransitionConflictError();
    }
    tx.update(ref, {
      ...params.patch,
      updatedAt: new Date().toISOString(),
      statusHistory: FieldValue.arrayUnion(params.historyEntry),
    });
  });

  const updated = await getExpenseClaim(params.db, params.claimId);
  if (!updated) {
    throw new Error("Note introuvable après transition");
  }
  return updated;
}

export type ListExpenseFilters = {
  createdByUid?: string | undefined;
  statuses?: ExpenseStatus[] | undefined;
  excludeDraftsOfOthers?: { viewerUid: string } | undefined;
};

export async function listExpenseClaims(
  db: Firestore,
  filters: ListExpenseFilters
): Promise<ExpenseClaim[]> {
  // Pas d'orderBy Firestore : évite les index composites en construction
  // (tri en mémoire, volume club faible).
  let query: Query = db.collection(EXPENSE_CLAIMS_COLLECTION);

  if (filters.createdByUid) {
    query = query.where("createdByUid", "==", filters.createdByUid);
  } else if (filters.statuses && filters.statuses.length === 1) {
    query = query.where("status", "==", filters.statuses[0]);
  }

  query = query.limit(200);

  const snap = await query.get();
  let claims = snap.docs.map((doc) =>
    mapExpenseClaimDoc(doc.id, (doc.data() ?? {}) as Record<string, unknown>)
  );

  if (filters.statuses && filters.statuses.length > 0) {
    const allowed = new Set(filters.statuses);
    claims = claims.filter((c) => allowed.has(c.status));
  }

  if (filters.excludeDraftsOfOthers) {
    const viewerUid = filters.excludeDraftsOfOthers.viewerUid;
    claims = claims.filter(
      (c) => c.status !== "draft" || c.createdByUid === viewerUid
    );
  }

  claims.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  return claims;
}

export async function syncUserDisplayNameIfNeeded(params: {
  db: Firestore;
  uid: string;
  civilName: string;
  currentDisplayName: string | null;
}): Promise<void> {
  if (isUsableCivilName(params.currentDisplayName)) {
    return;
  }
  await params.db.collection("users").doc(params.uid).set(
    {
      displayName: params.civilName,
      updatedAt: FieldValue.serverTimestamp(),
    },
    { merge: true }
  );
}
