import { hasAnyRole, USER_ROLES, type UserRole } from "@/lib/auth/roles";

export const EQUIPMENT_SHOP_ROLES = [
  USER_ROLES.ADMIN,
  USER_ROLES.SECRETARY,
  USER_ROLES.ASSISTANT_SECRETARY,
  USER_ROLES.BOARD_MEMBER,
  USER_ROLES.TREASURER,
  USER_ROLES.COACH,
  USER_ROLES.PLAYER,
] as const;

export const EQUIPMENT_STAFF_ROLES = [
  USER_ROLES.ADMIN,
  USER_ROLES.SECRETARY,
  USER_ROLES.COACH,
] as const;

export const EQUIPMENT_ORDER_FOR_MEMBER_ROLES = EQUIPMENT_STAFF_ROLES;

export const EQUIPMENT_PAYMENT_ROLES = [
  USER_ROLES.ADMIN,
  USER_ROLES.SECRETARY,
  USER_ROLES.TREASURER,
] as const;

export const EQUIPMENT_BACKOFFICE_ROLES = [
  USER_ROLES.ADMIN,
  USER_ROLES.SECRETARY,
  USER_ROLES.COACH,
  USER_ROLES.TREASURER,
] as const;

/** Catalogue et gestion visibles tant que les ventes sont fermées. */
export const EQUIPMENT_CATALOG_PREVIEW_ROLES = [
  USER_ROLES.ADMIN,
  USER_ROLES.SECRETARY,
] as const;

export function isEquipmentStaff(role: UserRole): boolean {
  return hasAnyRole(role, EQUIPMENT_STAFF_ROLES);
}

export function canOrderEquipmentForMember(role: UserRole): boolean {
  return hasAnyRole(role, EQUIPMENT_ORDER_FOR_MEMBER_ROLES);
}

export function canRecordEquipmentPayment(role: UserRole): boolean {
  return hasAnyRole(role, EQUIPMENT_PAYMENT_ROLES);
}

export function canAccessEquipmentBackoffice(role: UserRole): boolean {
  return hasAnyRole(role, EQUIPMENT_BACKOFFICE_ROLES);
}

export function canPreviewEquipmentCatalog(role: UserRole): boolean {
  return hasAnyRole(role, EQUIPMENT_CATALOG_PREVIEW_ROLES);
}
