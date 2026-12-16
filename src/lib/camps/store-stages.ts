import type { Firestore } from "firebase-admin/firestore";
import {
  CAMP_ATTENDANCE_MARKS_COLLECTION,
  CAMP_ENROLLMENTS_COLLECTION,
  CAMP_SESSIONS_COLLECTION,
  CAMP_STAGES_COLLECTION,
  type CampStageStatus,
} from "./constants";
import { mapStage, nowIso } from "./store-mappers";
import type { CampStage, CampStageListItem } from "./types";

export async function listStages(db: Firestore): Promise<CampStageListItem[]> {
  const snap = await db.collection(CAMP_STAGES_COLLECTION).orderBy("startDate", "desc").get();
  const stages = snap.docs.map((doc) => mapStage(doc.id, doc.data() as Record<string, unknown>));

  const items: CampStageListItem[] = [];
  for (const stage of stages) {
    const [sessionsSnap, enrollmentsSnap] = await Promise.all([
      db.collection(CAMP_SESSIONS_COLLECTION).where("stageId", "==", stage.id).get(),
      db.collection(CAMP_ENROLLMENTS_COLLECTION).where("stageId", "==", stage.id).get(),
    ]);
    const activeCount = enrollmentsSnap.docs.filter(
      (doc) => (doc.data() as { status?: string }).status !== "cancelled"
    ).length;
    items.push({
      ...stage,
      sessionCount: sessionsSnap.size,
      enrollmentCount: activeCount,
    });
  }
  return items;
}

export async function getStage(db: Firestore, stageId: string): Promise<CampStage | null> {
  const doc = await db.collection(CAMP_STAGES_COLLECTION).doc(stageId).get();
  if (!doc.exists) return null;
  return mapStage(doc.id, doc.data() as Record<string, unknown>);
}

export async function createStage(
  db: Firestore,
  params: {
    title: string;
    startDate: string;
    endDate: string;
    status?: CampStageStatus;
    notes?: string;
    uid: string;
  }
): Promise<CampStage> {
  const now = nowIso();
  const ref = db.collection(CAMP_STAGES_COLLECTION).doc();
  const payload = {
    title: params.title,
    startDate: params.startDate,
    endDate: params.endDate,
    status: params.status ?? "draft",
    notes: params.notes ?? "",
    createdAt: now,
    createdByUid: params.uid,
    updatedAt: now,
    updatedByUid: params.uid,
  };
  await ref.set(payload);
  return mapStage(ref.id, payload);
}

export async function updateStage(
  db: Firestore,
  stageId: string,
  patch: Partial<{
    title: string;
    startDate: string;
    endDate: string;
    status: CampStageStatus;
    notes: string;
  }>,
  uid: string
): Promise<CampStage | null> {
  const ref = db.collection(CAMP_STAGES_COLLECTION).doc(stageId);
  const existing = await ref.get();
  if (!existing.exists) return null;
  await ref.update({
    ...patch,
    updatedAt: nowIso(),
    updatedByUid: uid,
  });
  const updated = await ref.get();
  return mapStage(updated.id, updated.data() as Record<string, unknown>);
}

export async function deleteStage(db: Firestore, stageId: string): Promise<boolean> {
  const ref = db.collection(CAMP_STAGES_COLLECTION).doc(stageId);
  const existing = await ref.get();
  if (!existing.exists) return false;

  const [sessions, enrollments, marks] = await Promise.all([
    db.collection(CAMP_SESSIONS_COLLECTION).where("stageId", "==", stageId).get(),
    db.collection(CAMP_ENROLLMENTS_COLLECTION).where("stageId", "==", stageId).get(),
    db.collection(CAMP_ATTENDANCE_MARKS_COLLECTION).where("stageId", "==", stageId).get(),
  ]);

  let batch = db.batch();
  let ops = 0;
  const commitIfNeeded = async () => {
    if (ops >= 400) {
      await batch.commit();
      batch = db.batch();
      ops = 0;
    }
  };

  for (const doc of [...sessions.docs, ...enrollments.docs, ...marks.docs]) {
    batch.delete(doc.ref);
    ops += 1;
    await commitIfNeeded();
  }
  batch.delete(ref);
  await batch.commit();
  return true;
}
