import type { AttendanceMarkKind } from "@/lib/attendance/constants";
import type {
  CampEnrollmentStatus,
  CampStageStatus,
} from "@/lib/camps/constants";
import type { MemberLedgerView } from "@/lib/member-ledger/types";
import type { PaymentDocumentsAvailability } from "@/lib/club-registration/payment-documents/types";

export type MemberProfileSlot = {
  slotId: string;
  label: string;
};

export type MemberProfileAttendanceItem = {
  id: string;
  date: string;
  slotId: string;
  slotLabel: string;
  kind: AttendanceMarkKind;
  markedAt: string;
};

export type MemberProfileCampSession = {
  sessionId: string;
  date: string;
  dateLabel: string;
  timeLabel: string;
  label: string;
};

export type MemberProfileCampEnrollment = {
  enrollmentId: string;
  stageId: string;
  stageTitle: string;
  stageStatus: CampStageStatus;
  stageStatusLabel: string;
  status: CampEnrollmentStatus;
  startDate: string;
  endDate: string;
  dateRangeLabel: string;
  selectAllSessions: boolean;
  sessions: MemberProfileCampSession[];
};

export type MemberProfileIdentity = {
  registrationId: string;
  firstName: string;
  lastName: string;
  displayName: string;
  seasonLabel: string;
  status: string | null;
  ffttLicense: string | null;
  submitterUid: string | null;
  submitterAccountEmail: string | null;
  submitterRole: string | null;
  linkedAccountUids: string[] | null;
  linkedAccountEmails: string[];
  slotIds: string[];
};

export type MemberProfileResponse = {
  identity: MemberProfileIdentity;
  slots: MemberProfileSlot[];
  attendance: MemberProfileAttendanceItem[];
  camps: MemberProfileCampEnrollment[];
  finance: MemberLedgerView;
  documents: PaymentDocumentsAvailability;
  viewer: {
    isOwner: boolean;
    canManage: boolean;
  };
};
