import type { Firestore } from "firebase-admin/firestore";
import { computeAgeAt } from "@/lib/club-registration/age";
import { formatPersonDisplayName } from "@/lib/shared/person-name-format";
import { CAMP_ATTENDANCE_MARKS_COLLECTION } from "./constants";
import { buildCampAttendanceMarkId } from "./mark-id";
import { mapMark, nowIso } from "./store-mappers";
import { getEnrollment, listEnrollmentsForStage } from "./store-enrollments";
import { getSession, listSessionsForStage } from "./store-sessions";
import { getStage } from "./store-stages";
import type {
  CampAttendanceMark,
  CampRosterPerson,
  CampSession,
  CampStage,
} from "./types";

export async function listMarksForSession(
  db: Firestore,
  sessionId: string
): Promise<CampAttendanceMark[]> {
  const snap = await db
    .collection(CAMP_ATTENDANCE_MARKS_COLLECTION)
    .where("sessionId", "==", sessionId)
    .get();
  return snap.docs.map((doc) => mapMark(doc.id, doc.data() as Record<string, unknown>));
}

export async function upsertCampAttendanceMark(
  db: Firestore,
  params: {
    sessionId: string;
    enrollmentId: string;
    uid: string;
  }
): Promise<CampAttendanceMark> {
  const [session, enrollment] = await Promise.all([
    getSession(db, params.sessionId),
    getEnrollment(db, params.enrollmentId),
  ]);
  if (!session) throw new Error("Créneau introuvable");
  if (!enrollment || enrollment.status !== "active") {
    throw new Error("Inscription introuvable");
  }
  if (enrollment.stageId !== session.stageId) {
    throw new Error("L'inscription n'appartient pas à ce stage");
  }
  if (!enrollment.sessionIds.includes(session.id)) {
    throw new Error("Ce participant n'est pas inscrit à ce créneau");
  }

  const id = buildCampAttendanceMarkId(session.id, enrollment.id);
  const displayName = formatPersonDisplayName(
    enrollment.person.firstName,
    enrollment.person.lastName
  );
  const payload = {
    stageId: session.stageId,
    sessionId: session.id,
    enrollmentId: enrollment.id,
    displayName,
    markedAt: nowIso(),
    markedByUid: params.uid,
  };
  await db.collection(CAMP_ATTENDANCE_MARKS_COLLECTION).doc(id).set(payload);
  return mapMark(id, payload);
}

export async function deleteCampAttendanceMark(
  db: Firestore,
  sessionId: string,
  enrollmentId: string
): Promise<boolean> {
  const id = buildCampAttendanceMarkId(sessionId, enrollmentId);
  const ref = db.collection(CAMP_ATTENDANCE_MARKS_COLLECTION).doc(id);
  const existing = await ref.get();
  if (!existing.exists) return false;
  await ref.delete();
  return true;
}

export async function buildSessionRoster(
  db: Firestore,
  sessionId: string
): Promise<{
  session: CampSession;
  stage: CampStage;
  sessions: CampSession[];
  people: CampRosterPerson[];
}> {
  const session = await getSession(db, sessionId);
  if (!session) throw new Error("Créneau introuvable");
  const stage = await getStage(db, session.stageId);
  if (!stage) throw new Error("Stage introuvable");

  const [enrollments, marks, sessions] = await Promise.all([
    listEnrollmentsForStage(db, session.stageId),
    listMarksForSession(db, sessionId),
    listSessionsForStage(db, session.stageId),
  ]);
  const presentIds = new Set(marks.map((m) => m.enrollmentId));
  const sessionDate = (() => {
    const [y, m, d] = session.date.split("-").map(Number);
    if (!y || !m || !d) return new Date();
    return new Date(y, m - 1, d);
  })();

  const people = enrollments
    .filter((e) => e.sessionIds.includes(sessionId))
    .map((e) => {
      const age = e.person.birthDate
        ? computeAgeAt(e.person.birthDate, sessionDate)
        : null;
      return {
        enrollmentId: e.id,
        displayName:
          formatPersonDisplayName(e.person.firstName, e.person.lastName) || e.id,
        kind: e.kind,
        registrationId: e.registrationId,
        age,
        present: presentIds.has(e.id),
      } satisfies CampRosterPerson;
    });

  return { session, stage, sessions, people };
}
