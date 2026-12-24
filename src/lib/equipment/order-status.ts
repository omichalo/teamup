import type { EquipmentOrderStatus } from "./types";

const TRANSITIONS: Record<EquipmentOrderStatus, EquipmentOrderStatus[]> = {
  submitted: ["preparing", "cancelled"],
  preparing: ["ready", "cancelled"],
  ready: ["delivered", "cancelled"],
  delivered: [],
  cancelled: [],
};

export function canTransitionOrderStatus(
  from: EquipmentOrderStatus,
  to: EquipmentOrderStatus
): boolean {
  return TRANSITIONS[from].includes(to);
}

export const EQUIPMENT_ORDER_STATUS_LABELS: Record<EquipmentOrderStatus, string> =
  {
    submitted: "Commandée",
    preparing: "En préparation",
    ready: "À retirer",
    delivered: "Remise",
    cancelled: "Annulée",
  };
