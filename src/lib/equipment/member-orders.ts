import {
  attendanceHandoverRegistrationIds,
  type AttendanceLinkedRegistration,
} from "./attendance-handover";
import { canAccessEquipmentOrder } from "./access-order";
import {
  equipmentOrderSummary,
  formatEquipmentOrderDate,
} from "./order-display";
import type { EquipmentOrder } from "./types";
import type { UserRole } from "@/lib/auth/roles";

export type MemberEquipmentOrderItem = {
  orderId: string;
  orderNumber: string;
  createdAt: string;
  dateLabel: string;
  summary: string;
  totalCents: number;
  status: EquipmentOrder["status"];
  paymentStatus: EquipmentOrder["paymentStatus"];
  pickupSiteLabel: string | null;
  canOpen: boolean;
};

export function equipmentOrderBelongsToRegistration(params: {
  order: Pick<
    EquipmentOrder,
    "beneficiaryRegistrationId" | "beneficiaryUid" | "beneficiaryName"
  >;
  registrationId: string;
  linkedByUid: Record<string, AttendanceLinkedRegistration[]>;
}): boolean {
  if (params.order.beneficiaryRegistrationId) {
    return params.order.beneficiaryRegistrationId === params.registrationId;
  }
  return attendanceHandoverRegistrationIds({
    beneficiaryRegistrationId: null,
    beneficiaryUid: params.order.beneficiaryUid,
    beneficiaryName: params.order.beneficiaryName,
    linkedByUid: params.linkedByUid,
  }).includes(params.registrationId);
}

export function toMemberEquipmentOrderItem(params: {
  order: EquipmentOrder;
  role: UserRole;
  uid: string;
}): MemberEquipmentOrderItem {
  return {
    orderId: params.order.id,
    orderNumber: params.order.orderNumber,
    createdAt: params.order.createdAt,
    dateLabel: formatEquipmentOrderDate(params.order.createdAt),
    summary: equipmentOrderSummary(params.order),
    totalCents: params.order.totalCents,
    status: params.order.status,
    paymentStatus: params.order.paymentStatus,
    pickupSiteLabel: params.order.pickupSiteLabel,
    canOpen: canAccessEquipmentOrder({
      role: params.role,
      uid: params.uid,
      order: params.order,
    }),
  };
}
