import { isExpenseManager } from "@/lib/expenses/access";
import type { UserRole } from "@/lib/auth/roles";
import type { ExpenseAdvance } from "./types";

export function canAccessExpenseAdvance(params: {
  role: UserRole;
  uid: string;
  advance: ExpenseAdvance;
}): boolean {
  if (isExpenseManager(params.role)) {
    return true;
  }
  return params.uid === params.advance.beneficiaryUid;
}
