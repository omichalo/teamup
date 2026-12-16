import type {
  CampEnrollmentKind,
  CampEnrollmentStatus,
  CampStageStatus,
} from "./constants";

export type CampPersonSnapshot = {
  firstName: string;
  lastName: string;
  birthDate: string;
  phone: string;
  email: string;
};

export type CampStage = {
  id: string;
  title: string;
  status: CampStageStatus;
  startDate: string;
  endDate: string;
  notes: string;
  createdAt: string;
  createdByUid: string;
  updatedAt: string;
  updatedByUid: string;
};

export type CampSession = {
  id: string;
  stageId: string;
  date: string;
  startMinutes: number;
  endMinutes: number;
  label: string;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
};

export type CampEnrollment = {
  id: string;
  stageId: string;
  kind: CampEnrollmentKind;
  status: CampEnrollmentStatus;
  registrationId: string | null;
  ownerUid: string | null;
  person: CampPersonSnapshot;
  sessionIds: string[];
  selectAllSessions: boolean;
  createdAt: string;
  createdByUid: string;
  updatedAt: string;
  updatedByUid: string;
};

export type CampAttendanceMark = {
  id: string;
  stageId: string;
  sessionId: string;
  enrollmentId: string;
  displayName: string;
  markedAt: string;
  markedByUid: string;
};

export type CampMemberSearchHit = {
  registrationId: string;
  firstName: string;
  lastName: string;
  displayName: string;
  birthDate: string;
  phone: string;
  email: string;
  alreadyEnrolled: boolean;
  /** Champs civilité absents du dossier (à compléter pour le stage). */
  missingCivilite: Array<
    "firstName" | "lastName" | "birthDate" | "phone" | "email"
  >;
};

export type CampRosterPerson = {
  enrollmentId: string;
  displayName: string;
  kind: CampEnrollmentKind;
  registrationId: string | null;
  age: number | null;
  present: boolean;
};

export type CampStageListItem = CampStage & {
  sessionCount: number;
  enrollmentCount: number;
};
