export const CAMP_STAGES_COLLECTION = "campStages";
export const CAMP_SESSIONS_COLLECTION = "campSessions";
export const CAMP_ENROLLMENTS_COLLECTION = "campEnrollments";
export const CAMP_ATTENDANCE_MARKS_COLLECTION = "campAttendanceMarks";

export const CAMP_TIMEZONE = "Europe/Paris";

export const CAMP_STAGE_STATUSES = ["draft", "open", "closed"] as const;
export type CampStageStatus = (typeof CAMP_STAGE_STATUSES)[number];

export const CAMP_STAGE_STATUS_LABELS: Record<CampStageStatus, string> = {
  draft: "Brouillon",
  open: "Ouvert",
  closed: "Clôturé",
};

export const CAMP_ENROLLMENT_KINDS = ["member", "external"] as const;
export type CampEnrollmentKind = (typeof CAMP_ENROLLMENT_KINDS)[number];

export const CAMP_ENROLLMENT_STATUSES = ["active", "cancelled"] as const;
export type CampEnrollmentStatus = (typeof CAMP_ENROLLMENT_STATUSES)[number];

export const YMD_RE = /^\d{4}-\d{2}-\d{2}$/;

export const CAMP_MEMBER_SEARCH_LIMIT = 20;
export const CAMP_MEMBER_SEARCH_SCAN_LIMIT = 500;

export const CAMP_TITLE_MAX = 160;
export const CAMP_LABEL_MAX = 120;
