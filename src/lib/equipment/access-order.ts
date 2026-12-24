import type { UserRole } from "@/lib/auth/roles";
import { canAccessEquipmentBackoffice } from "./access";
import type { EquipmentOrder } from "./types";

export function canAccessEquipmentOrder(params: {
  role: UserRole;
  uid: string;
  order: EquipmentOrder;
}): boolean {
  if (canAccessEquipmentBackoffice(params.role)) return true;
  return (
    params.order.placedByUid === params.uid ||
    params.order.beneficiaryUid === params.uid
  );
}
