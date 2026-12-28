import { isEquipmentOrderPrepared } from "./order-complete";
import { equipmentOrderSummary } from "./order-display";
import type { EquipmentOrder } from "./types";

export type EquipmentAttendanceHandover = {
  orderId: string;
  orderNumber: string;
  registrationIds: string[];
  summary: string;
  unpaid: boolean;
};

export type AttendanceLinkedRegistration = {
  registrationId: string;
  name: string;
};

export function isAttendanceReadyOrder(
  order: {
    status: EquipmentOrder["status"];
    pickupSiteId: EquipmentOrder["pickupSiteId"];
    lines: Array<
      Pick<
        EquipmentOrder["lines"][number],
        "toOrderQty" | "reservedQty" | "fulfilledFromStockQty" | "quantity"
      >
    >;
  },
  siteId: string
): boolean {
  return (
    order.status === "ready" &&
    order.pickupSiteId === siteId &&
    isEquipmentOrderPrepared(order.lines)
  );
}

export function attendanceHandoverRegistrationIds(params: {
  beneficiaryRegistrationId: string | null;
  beneficiaryUid: string | null;
  beneficiaryName: string;
  linkedByUid: Record<string, AttendanceLinkedRegistration[]>;
}): string[] {
  if (params.beneficiaryRegistrationId) {
    return [params.beneficiaryRegistrationId];
  }
  const uid = params.beneficiaryUid?.trim();
  if (!uid) return [];
  const linked = params.linkedByUid[uid] ?? [];
  if (linked.length === 1) {
    const only = linked[0];
    return only ? [only.registrationId] : [];
  }
  return linked
    .filter((item) => item.name === params.beneficiaryName)
    .map((item) => item.registrationId);
}

export function toAttendanceHandover(
  order: EquipmentOrder,
  registrationIds: string[]
): EquipmentAttendanceHandover {
  return {
    orderId: order.id,
    orderNumber: order.orderNumber,
    registrationIds,
    summary: equipmentOrderSummary(order),
    unpaid: order.paymentStatus !== "paid",
  };
}

export function handoversForRegistration(
  handovers: EquipmentAttendanceHandover[],
  registrationId: string | undefined
): EquipmentAttendanceHandover[] {
  if (!registrationId) return [];
  return handovers.filter((item) =>
    item.registrationIds.includes(registrationId)
  );
}
