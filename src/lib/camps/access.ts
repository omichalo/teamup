import { hasAnyRole, USER_ROLES, type UserRole } from "@/lib/auth/roles";

/** Création / édition stage et créneaux. */
export const CAMP_MANAGER_ROLES = [
  USER_ROLES.ADMIN,
  USER_ROLES.SECRETARY,
] as const;

/** Création / édition / annulation des inscriptions stage. */
export const CAMP_ENROLLMENT_EDITOR_ROLES = [
  USER_ROLES.ADMIN,
  USER_ROLES.SECRETARY,
  USER_ROLES.COACH,
] as const;

/** Lecture stages, inscrits, pointages. */
export const CAMP_VIEWER_ROLES = [
  USER_ROLES.ADMIN,
  USER_ROLES.SECRETARY,
  USER_ROLES.ASSISTANT_SECRETARY,
  USER_ROLES.BOARD_MEMBER,
  USER_ROLES.COACH,
] as const;

/** Écriture du pointage séance. */
export const CAMP_ATTENDANCE_OPERATOR_ROLES = [
  USER_ROLES.ADMIN,
  USER_ROLES.SECRETARY,
  USER_ROLES.COACH,
] as const;

export function isCampManager(role: UserRole): boolean {
  return hasAnyRole(role, CAMP_MANAGER_ROLES);
}

export function isCampEnrollmentEditor(role: UserRole): boolean {
  return hasAnyRole(role, CAMP_ENROLLMENT_EDITOR_ROLES);
}

export function isCampViewer(role: UserRole): boolean {
  return hasAnyRole(role, CAMP_VIEWER_ROLES);
}

export function isCampAttendanceOperator(role: UserRole): boolean {
  return hasAnyRole(role, CAMP_ATTENDANCE_OPERATOR_ROLES);
}
