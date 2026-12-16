import type { Firestore } from "firebase-admin/firestore";
import { COLLECTION as REGISTRATIONS_COLLECTION } from "@/lib/club-registration/list-registrations";
import { effectiveLinkedAccountUids } from "@/lib/club-registration/effective-linked-accounts";
import {
  CAMP_ENROLLMENTS_COLLECTION,
  type CampEnrollmentKind,
  type CampEnrollmentStatus,
} from "./constants";
import { missingCiviliteKeys } from "./civilite";
import { asString, mapEnrollment, nowIso } from "./store-mappers";
import { listSessionsForStage } from "./store-sessions";
import type { CampEnrollment, CampPersonSnapshot } from "./types";

export async function listEnrollmentsForStage(
  db: Firestore,
  stageId: string,
  options?: { includeCancelled?: boolean }
): Promise<CampEnrollment[]> {
  const snap = await db
    .collection(CAMP_ENROLLMENTS_COLLECTION)
    .where("stageId", "==", stageId)
    .get();
  const rows = snap.docs.map((doc) =>
    mapEnrollment(doc.id, doc.data() as Record<string, unknown>)
  );
  const filtered = options?.includeCancelled
    ? rows
    : rows.filter((row) => row.status === "active");
  return filtered.sort((a, b) => {
    const last = a.person.lastName.localeCompare(b.person.lastName, "fr");
    if (last !== 0) return last;
    return a.person.firstName.localeCompare(b.person.firstName, "fr");
  });
}

export async function getEnrollment(
  db: Firestore,
  enrollmentId: string
): Promise<CampEnrollment | null> {
  const doc = await db.collection(CAMP_ENROLLMENTS_COLLECTION).doc(enrollmentId).get();
  if (!doc.exists) return null;
  return mapEnrollment(doc.id, doc.data() as Record<string, unknown>);
}

/** Inscriptions stage rattachées à un dossier adhérent. */
export async function listEnrollmentsForRegistration(
  db: Firestore,
  registrationId: string,
  options?: { includeCancelled?: boolean }
): Promise<CampEnrollment[]> {
  const snap = await db
    .collection(CAMP_ENROLLMENTS_COLLECTION)
    .where("registrationId", "==", registrationId)
    .get();
  const rows = snap.docs.map((doc) =>
    mapEnrollment(doc.id, doc.data() as Record<string, unknown>)
  );
  const filtered = options?.includeCancelled
    ? rows
    : rows.filter((row) => row.status === "active");
  return filtered.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function loadMemberRegistrationForCamp(
  db: Firestore,
  registrationId: string
): Promise<{
  person: CampPersonSnapshot;
  ownerUid: string | null;
  missing: ReturnType<typeof missingCiviliteKeys>;
} | null> {
  const doc = await db.collection(REGISTRATIONS_COLLECTION).doc(registrationId).get();
  if (!doc.exists) return null;
  const data = doc.data() as Record<string, unknown>;
  const person: CampPersonSnapshot = {
    firstName: asString(data.firstName),
    lastName: asString(data.lastName),
    birthDate: asString(data.birthDate),
    phone: asString(data.adherentPhonePrimary),
    email: asString(data.adherentEmail),
  };
  const linked = effectiveLinkedAccountUids(data);
  return {
    person,
    ownerUid: linked[0] ?? null,
    missing: missingCiviliteKeys(person),
  };
}

export async function createEnrollment(
  db: Firestore,
  params: {
    stageId: string;
    kind: CampEnrollmentKind;
    registrationId?: string;
    person?: CampPersonSnapshot;
    selectAllSessions?: boolean;
    sessionIds?: string[];
    uid: string;
  }
): Promise<CampEnrollment> {
  const sessions = await listSessionsForStage(db, params.stageId);
  if (sessions.length === 0) {
    throw new Error("Ajoutez au moins un créneau avant d'inscrire un participant");
  }

  const selectAll = params.selectAllSessions !== false;
  const sessionIds = selectAll
    ? sessions.map((s) => s.id)
    : (params.sessionIds ?? []).filter((id) => sessions.some((s) => s.id === id));

  if (sessionIds.length === 0) {
    throw new Error("Sélectionnez au moins un créneau valide");
  }

  let person: CampPersonSnapshot;
  let ownerUid: string | null = null;
  let registrationId: string | null = null;

  if (params.kind === "member") {
    if (!params.registrationId) {
      throw new Error("Adhérent requis");
    }
    const existing = await listEnrollmentsForStage(db, params.stageId);
    if (existing.some((e) => e.registrationId === params.registrationId)) {
      throw new Error("Cet adhérent est déjà inscrit à ce stage");
    }
    const loaded = await loadMemberRegistrationForCamp(db, params.registrationId);
    if (!loaded) {
      throw new Error("Dossier adhérent introuvable");
    }
    // Adhérent : snapshot tel quel (civilité complète non exigée — réservée aux extérieurs).
    if (!loaded.person.firstName.trim() && !loaded.person.lastName.trim()) {
      throw new Error("Dossier adhérent sans nom");
    }
    person = params.person ?? loaded.person;
    ownerUid = loaded.ownerUid;
    registrationId = params.registrationId;
  } else {
    if (!params.person) {
      throw new Error("Identité requise");
    }
    person = params.person;
  }

  const now = nowIso();
  const ref = db.collection(CAMP_ENROLLMENTS_COLLECTION).doc();
  const payload = {
    stageId: params.stageId,
    kind: params.kind,
    status: "active" as const,
    registrationId,
    ownerUid,
    person,
    sessionIds,
    selectAllSessions: selectAll,
    createdAt: now,
    createdByUid: params.uid,
    updatedAt: now,
    updatedByUid: params.uid,
  };
  await ref.set(payload);
  return mapEnrollment(ref.id, payload);
}

export async function updateEnrollment(
  db: Firestore,
  enrollmentId: string,
  patch: {
    person?: CampPersonSnapshot;
    selectAllSessions?: boolean;
    sessionIds?: string[];
    status?: CampEnrollmentStatus;
  },
  uid: string
): Promise<CampEnrollment | null> {
  const ref = db.collection(CAMP_ENROLLMENTS_COLLECTION).doc(enrollmentId);
  const existing = await ref.get();
  if (!existing.exists) return null;
  const current = mapEnrollment(existing.id, existing.data() as Record<string, unknown>);

  const sessions = await listSessionsForStage(db, current.stageId);
  const selectAll =
    patch.selectAllSessions !== undefined
      ? patch.selectAllSessions
      : current.selectAllSessions;

  let sessionIds = current.sessionIds;
  if (patch.selectAllSessions === true) {
    sessionIds = sessions.map((s) => s.id);
  }
  if (patch.sessionIds) {
    sessionIds = patch.sessionIds.filter((id) => sessions.some((s) => s.id === id));
  }
  if (!selectAll && sessionIds.length === 0) {
    throw new Error("Sélectionnez au moins un créneau");
  }

  await ref.update({
    ...(patch.person ? { person: patch.person } : {}),
    ...(patch.status ? { status: patch.status } : {}),
    selectAllSessions: selectAll,
    sessionIds,
    updatedAt: nowIso(),
    updatedByUid: uid,
  });
  const updated = await ref.get();
  return mapEnrollment(updated.id, updated.data() as Record<string, unknown>);
}
