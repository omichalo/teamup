import type {
  CampEnrollmentKind,
  CampEnrollmentStatus,
  CampStageStatus,
} from "./constants";
import type {
  CampAttendanceMark,
  CampEnrollment,
  CampPersonSnapshot,
  CampSession,
  CampStage,
} from "./types";

export function nowIso(): string {
  return new Date().toISOString();
}

export function asString(value: unknown, fallback = ""): string {
  return typeof value === "string" ? value : fallback;
}

export function asStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is string => typeof item === "string");
}

export function mapStage(id: string, data: Record<string, unknown>): CampStage {
  return {
    id,
    title: asString(data.title),
    status: asString(data.status, "draft") as CampStageStatus,
    startDate: asString(data.startDate),
    endDate: asString(data.endDate),
    notes: asString(data.notes),
    createdAt: asString(data.createdAt),
    createdByUid: asString(data.createdByUid),
    updatedAt: asString(data.updatedAt),
    updatedByUid: asString(data.updatedByUid),
  };
}

export function mapSession(id: string, data: Record<string, unknown>): CampSession {
  return {
    id,
    stageId: asString(data.stageId),
    date: asString(data.date),
    startMinutes: typeof data.startMinutes === "number" ? data.startMinutes : 0,
    endMinutes: typeof data.endMinutes === "number" ? data.endMinutes : 0,
    label: asString(data.label),
    sortOrder: typeof data.sortOrder === "number" ? data.sortOrder : 0,
    createdAt: asString(data.createdAt),
    updatedAt: asString(data.updatedAt),
  };
}

export function mapPerson(value: unknown): CampPersonSnapshot {
  const raw = value && typeof value === "object" ? (value as Record<string, unknown>) : {};
  return {
    firstName: asString(raw.firstName),
    lastName: asString(raw.lastName),
    birthDate: asString(raw.birthDate),
    phone: asString(raw.phone),
    email: asString(raw.email),
  };
}

export function mapEnrollment(
  id: string,
  data: Record<string, unknown>
): CampEnrollment {
  return {
    id,
    stageId: asString(data.stageId),
    kind: asString(data.kind, "external") as CampEnrollmentKind,
    status: asString(data.status, "active") as CampEnrollmentStatus,
    registrationId:
      typeof data.registrationId === "string" && data.registrationId
        ? data.registrationId
        : null,
    ownerUid: typeof data.ownerUid === "string" && data.ownerUid ? data.ownerUid : null,
    person: mapPerson(data.person),
    sessionIds: asStringArray(data.sessionIds),
    selectAllSessions: data.selectAllSessions !== false,
    createdAt: asString(data.createdAt),
    createdByUid: asString(data.createdByUid),
    updatedAt: asString(data.updatedAt),
    updatedByUid: asString(data.updatedByUid),
  };
}

export function mapMark(
  id: string,
  data: Record<string, unknown>
): CampAttendanceMark {
  return {
    id,
    stageId: asString(data.stageId),
    sessionId: asString(data.sessionId),
    enrollmentId: asString(data.enrollmentId),
    displayName: asString(data.displayName),
    markedAt: asString(data.markedAt),
    markedByUid: asString(data.markedByUid),
  };
}

export function compareSessions(a: CampSession, b: CampSession): number {
  if (a.date !== b.date) return a.date.localeCompare(b.date);
  if (a.startMinutes !== b.startMinutes) return a.startMinutes - b.startMinutes;
  return a.sortOrder - b.sortOrder;
}
