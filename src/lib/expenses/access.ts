import { hasAnyRole, USER_ROLES, type UserRole } from "@/lib/auth/roles";
import { ALL_USER_ROLES } from "@/lib/auth/roles";
import type { ExpenseStatus } from "./types";

export const EXPENSE_MANAGER_ROLES = [
  USER_ROLES.ADMIN,
  USER_ROLES.TREASURER,
] as const;

export const EXPENSE_SUBMITTER_ROLES = ALL_USER_ROLES;

export function isExpenseManager(role: UserRole): boolean {
  return hasAnyRole(role, EXPENSE_MANAGER_ROLES);
}

export function canSubmitExpense(role: UserRole): boolean {
  return hasAnyRole(role, EXPENSE_SUBMITTER_ROLES);
}

/**
 * Lecture d’une note.
 * Les brouillons restent visibles uniquement par leur auteur
 * (y compris pour admin / trésorier) — aligné avec la liste manage.
 */
export function canAccessExpenseClaim(params: {
  role: UserRole;
  uid: string;
  createdByUid: string;
  status: ExpenseStatus | string;
}): boolean {
  if (params.status === "draft") {
    return params.uid === params.createdByUid;
  }
  if (isExpenseManager(params.role)) {
    return true;
  }
  return params.uid === params.createdByUid;
}

export function canEditExpenseDraft(params: {
  role: UserRole;
  uid: string;
  createdByUid: string;
  status: string;
}): boolean {
  if (params.status !== "draft" && params.status !== "rejected") {
    return false;
  }
  return params.uid === params.createdByUid;
}

/**
 * SQY Ping : un seul validateur (trésorier). L'auto-traitement est autorisé
 * (compta externe + commissaire aux comptes). À tracer via `isSelfManagedExpense`.
 */
export function canManageExpenseClaim(params: { role: UserRole }): boolean {
  return isExpenseManager(params.role);
}

/** True si le manager traite sa propre note (pour audit / confirmation UI). */
export function isSelfManagedExpense(params: {
  uid: string;
  createdByUid: string;
}): boolean {
  return params.uid === params.createdByUid;
}
