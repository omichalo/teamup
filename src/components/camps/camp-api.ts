import { summarizeZodFlatten } from "@/lib/camps/format-validation-errors";
import type {
  CampEnrollment,
  CampMemberSearchHit,
  CampRosterPerson,
  CampSession,
  CampStage,
  CampStageListItem,
} from "@/lib/camps/types";
import type { CampEnrollmentKind, CampStageStatus } from "@/lib/camps/constants";
import type { CampPersonSnapshot } from "@/lib/camps/types";

export class CampApiError extends Error {
  readonly details: unknown;
  constructor(message: string, details?: unknown) {
    super(message);
    this.name = "CampApiError";
    this.details = details;
  }
}

async function readJson<T>(res: Response): Promise<T> {
  const data = (await res.json()) as T & {
    error?: string;
    details?: unknown;
    fieldErrors?: unknown;
  };
  if (!res.ok) {
    const details = data.details ?? data.fieldErrors;
    const fromZod = summarizeZodFlatten(details, "");
    const message =
      fromZod ||
      (typeof data.error === "string" ? data.error : "Une erreur est survenue");
    throw new CampApiError(message, details);
  }
  return data;
}

export async function fetchCampStages(): Promise<CampStageListItem[]> {
  const res = await fetch("/api/club/camps/stages", { credentials: "include" });
  const data = await readJson<{ stages: CampStageListItem[] }>(res);
  return data.stages;
}

export async function createCampStage(body: {
  title: string;
  startDate: string;
  endDate: string;
  status?: CampStageStatus;
  notes?: string;
}): Promise<CampStage> {
  const res = await fetch("/api/club/camps/stages", {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await readJson<{ stage: CampStage }>(res);
  return data.stage;
}

export async function fetchCampStageDetail(stageId: string): Promise<{
  stage: CampStage;
  sessions: CampSession[];
  enrollments: CampEnrollment[];
}> {
  const res = await fetch(`/api/club/camps/stages/${stageId}`, {
    credentials: "include",
  });
  return readJson(res);
}

export async function patchCampStage(
  stageId: string,
  body: Partial<{
    title: string;
    startDate: string;
    endDate: string;
    status: CampStageStatus;
    notes: string;
  }>
): Promise<CampStage> {
  const res = await fetch(`/api/club/camps/stages/${stageId}`, {
    method: "PATCH",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await readJson<{ stage: CampStage }>(res);
  return data.stage;
}

export async function deleteCampStage(stageId: string): Promise<void> {
  const res = await fetch(`/api/club/camps/stages/${stageId}`, {
    method: "DELETE",
    credentials: "include",
  });
  await readJson(res);
}

export async function createCampSession(
  stageId: string,
  body: {
    date: string;
    startMinutes: number;
    endMinutes: number;
    label?: string;
  }
): Promise<CampSession> {
  const res = await fetch(`/api/club/camps/stages/${stageId}/sessions`, {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await readJson<{ session: CampSession }>(res);
  return data.session;
}

export async function patchCampSession(
  sessionId: string,
  body: Partial<{
    date: string;
    startMinutes: number;
    endMinutes: number;
    label: string;
  }>
): Promise<CampSession> {
  const res = await fetch(`/api/club/camps/sessions/${sessionId}`, {
    method: "PATCH",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await readJson<{ session: CampSession }>(res);
  return data.session;
}

export async function deleteCampSession(sessionId: string): Promise<void> {
  const res = await fetch(`/api/club/camps/sessions/${sessionId}`, {
    method: "DELETE",
    credentials: "include",
  });
  await readJson(res);
}

export async function fetchCampMemberCatalog(
  stageId: string
): Promise<CampMemberSearchHit[]> {
  const res = await fetch(`/api/club/camps/stages/${stageId}/members/catalog`, {
    credentials: "include",
  });
  const data = await readJson<{ members: CampMemberSearchHit[] }>(res);
  return data.members;
}

export async function createCampEnrollment(
  stageId: string,
  body: {
    kind: CampEnrollmentKind;
    registrationId?: string;
    person?: CampPersonSnapshot;
    selectAllSessions?: boolean;
    sessionIds?: string[];
  }
): Promise<CampEnrollment> {
  const res = await fetch(`/api/club/camps/stages/${stageId}/enrollments`, {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await readJson<{ enrollment: CampEnrollment }>(res);
  return data.enrollment;
}

export async function patchCampEnrollment(
  enrollmentId: string,
  body: {
    person?: CampPersonSnapshot;
    selectAllSessions?: boolean;
    sessionIds?: string[];
    status?: "active" | "cancelled";
  }
): Promise<CampEnrollment> {
  const res = await fetch(`/api/club/camps/enrollments/${enrollmentId}`, {
    method: "PATCH",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await readJson<{ enrollment: CampEnrollment }>(res);
  return data.enrollment;
}

export async function fetchCampRoster(sessionId: string): Promise<{
  session: CampSession;
  stage: CampStage;
  sessions: CampSession[];
  people: CampRosterPerson[];
}> {
  const res = await fetch(`/api/club/camps/sessions/${sessionId}/roster`, {
    credentials: "include",
  });
  return readJson(res);
}

export async function putCampMark(
  sessionId: string,
  enrollmentId: string
): Promise<void> {
  const res = await fetch("/api/club/camps/marks", {
    method: "PUT",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ sessionId, enrollmentId }),
  });
  await readJson(res);
}

export async function deleteCampMark(
  sessionId: string,
  enrollmentId: string
): Promise<void> {
  const res = await fetch("/api/club/camps/marks", {
    method: "DELETE",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ sessionId, enrollmentId }),
  });
  await readJson(res);
}
