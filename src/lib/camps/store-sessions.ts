import type { Firestore } from "firebase-admin/firestore";
import {
  CAMP_ATTENDANCE_MARKS_COLLECTION,
  CAMP_ENROLLMENTS_COLLECTION,
  CAMP_SESSIONS_COLLECTION,
} from "./constants";
import {
  asString,
  asStringArray,
  compareSessions,
  mapSession,
  nowIso,
} from "./store-mappers";
import type { CampSession } from "./types";

export async function listSessionsForStage(
  db: Firestore,
  stageId: string
): Promise<CampSession[]> {
  const snap = await db
    .collection(CAMP_SESSIONS_COLLECTION)
    .where("stageId", "==", stageId)
    .get();
  return snap.docs
    .map((doc) => mapSession(doc.id, doc.data() as Record<string, unknown>))
    .sort(compareSessions);
}

export async function getSession(
  db: Firestore,
  sessionId: string
): Promise<CampSession | null> {
  const doc = await db.collection(CAMP_SESSIONS_COLLECTION).doc(sessionId).get();
  if (!doc.exists) return null;
  return mapSession(doc.id, doc.data() as Record<string, unknown>);
}

export async function createSession(
  db: Firestore,
  params: {
    stageId: string;
    date: string;
    startMinutes: number;
    endMinutes: number;
    label?: string;
    sortOrder?: number;
  }
): Promise<CampSession> {
  const now = nowIso();
  const existing = await listSessionsForStage(db, params.stageId);
  const sortOrder = params.sortOrder ?? existing.length;
  const ref = db.collection(CAMP_SESSIONS_COLLECTION).doc();
  const payload = {
    stageId: params.stageId,
    date: params.date,
    startMinutes: params.startMinutes,
    endMinutes: params.endMinutes,
    label: params.label ?? "",
    sortOrder,
    createdAt: now,
    updatedAt: now,
  };
  await ref.set(payload);
  return mapSession(ref.id, payload);
}

export async function updateSession(
  db: Firestore,
  sessionId: string,
  patch: Partial<{
    date: string;
    startMinutes: number;
    endMinutes: number;
    label: string;
    sortOrder: number;
  }>
): Promise<CampSession | null> {
  const ref = db.collection(CAMP_SESSIONS_COLLECTION).doc(sessionId);
  const existing = await ref.get();
  if (!existing.exists) return null;
  await ref.update({ ...patch, updatedAt: nowIso() });
  const updated = await ref.get();
  return mapSession(updated.id, updated.data() as Record<string, unknown>);
}

export async function deleteSession(db: Firestore, sessionId: string): Promise<boolean> {
  const ref = db.collection(CAMP_SESSIONS_COLLECTION).doc(sessionId);
  const existing = await ref.get();
  if (!existing.exists) return false;

  const marks = await db
    .collection(CAMP_ATTENDANCE_MARKS_COLLECTION)
    .where("sessionId", "==", sessionId)
    .get();

  const batch = db.batch();
  for (const doc of marks.docs) {
    batch.delete(doc.ref);
  }
  batch.delete(ref);
  await batch.commit();

  const stageId = asString((existing.data() as Record<string, unknown>).stageId);
  if (stageId) {
    const enrollments = await db
      .collection(CAMP_ENROLLMENTS_COLLECTION)
      .where("stageId", "==", stageId)
      .get();
    const enrollBatch = db.batch();
    let touched = false;
    for (const doc of enrollments.docs) {
      const data = doc.data() as Record<string, unknown>;
      const sessionIds = asStringArray(data.sessionIds).filter((id) => id !== sessionId);
      if (sessionIds.length !== asStringArray(data.sessionIds).length) {
        enrollBatch.update(doc.ref, {
          sessionIds,
          selectAllSessions: false,
          updatedAt: nowIso(),
        });
        touched = true;
      }
    }
    if (touched) await enrollBatch.commit();
  }

  return true;
}
