import { isEquipmentOrderPrepared } from "./order-complete";
import type { EquipmentOrder, EquipmentOrderStatus } from "./types";

export type EquipmentPreparationFilter =
  | "all"
  | "submitted"
  | "preparing"
  | "missing-site";

type EquipmentQueueOrder = Pick<EquipmentOrder, "status" | "pickupSiteId"> & {
  complete?: boolean;
  lines?: EquipmentOrder["lines"];
};

export function isEquipmentOpenOrder(
  status: EquipmentOrderStatus
): boolean {
  return status !== "delivered" && status !== "cancelled";
}

function orderIsPrepared(order: EquipmentQueueOrder): boolean {
  if (order.complete != null && order.lines == null) return order.complete;
  if (!order.lines) return true;
  return isEquipmentOrderPrepared(order.lines);
}

export function isEquipmentPreparationOrder(
  order: EquipmentQueueOrder
): boolean {
  if (!isEquipmentOpenOrder(order.status)) return false;
  if (
    order.status === "ready" &&
    order.pickupSiteId &&
    orderIsPrepared(order)
  ) {
    return false;
  }
  return true;
}

export function matchesEquipmentPreparationFilter(
  order: Pick<EquipmentOrder, "status" | "pickupSiteId">,
  filter: EquipmentPreparationFilter
): boolean {
  if (filter === "all") return true;
  if (filter === "missing-site") return !order.pickupSiteId;
  return order.status === filter;
}

export function matchesEquipmentOrderQuery(
  order: Pick<EquipmentOrder, "beneficiaryName" | "orderNumber">,
  query: string
): boolean {
  const needle = query.trim().toLowerCase();
  if (!needle) return true;
  return (
    order.beneficiaryName.toLowerCase().includes(needle) ||
    order.orderNumber.toLowerCase().includes(needle)
  );
}

export function countEquipmentPreparationOrders(
  orders: EquipmentQueueOrder[]
): number {
  return orders.filter(isEquipmentPreparationOrder).length;
}

export function isEquipmentHandoffOrder(order: EquipmentQueueOrder): boolean {
  const prepared =
    order.complete ??
    (order.lines ? isEquipmentOrderPrepared(order.lines) : false);
  return (
    order.status === "ready" && Boolean(order.pickupSiteId) && prepared
  );
}

export function countEquipmentReadyOrders(
  orders: Array<
    Pick<EquipmentOrder, "status" | "pickupSiteId" | "lines">
  >
): number {
  return orders.filter(isEquipmentHandoffOrder).length;
}

export function countEquipmentUnpaidOrders(
  orders: Array<Pick<EquipmentOrder, "status" | "paymentStatus">>
): number {
  return orders.filter(
    (order) => order.paymentStatus === "unpaid" && order.status !== "cancelled"
  ).length;
}

export function countEquipmentSupplierQueue(params: {
  toOrderCount: number;
  otherToOrderCount: number;
  openLotCount: number;
}): number {
  return params.toOrderCount + params.otherToOrderCount + params.openLotCount;
}
