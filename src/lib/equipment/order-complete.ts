import type { EquipmentOrderLine, EquipmentOrderStatus } from "./types";

export const EQUIPMENT_ORDER_INCOMPLETE_MESSAGE =
  "La commande attend encore du matériel.";

export const EQUIPMENT_ORDER_UNPICKED_MESSAGE =
  "Confirmez d’abord la sortie du matériel réservé.";

type EquipmentLineStock = Pick<
  EquipmentOrderLine,
  "toOrderQty" | "reservedQty" | "fulfilledFromStockQty" | "quantity"
>;

export function remainingReservedFromStock(
  line: Pick<EquipmentOrderLine, "reservedQty" | "fulfilledFromStockQty">
): number {
  return Math.max(0, line.reservedQty - line.fulfilledFromStockQty);
}

export function canTakeEquipmentOrderFromStock(
  lines: Array<Pick<EquipmentOrderLine, "reservedQty" | "fulfilledFromStockQty">>
): boolean {
  return lines.some((line) => remainingReservedFromStock(line) > 0);
}

export function canServeEquipmentWaitingFromStock(
  lines: Array<
    Pick<EquipmentOrderLine, "productId" | "variantId" | "toOrderQty">
  >,
  sellableBySku: Record<string, number>
): boolean {
  return lines.some((line) => {
    if (line.toOrderQty <= 0) return false;
    const sku = `${line.productId}__${line.variantId}`;
    return (sellableBySku[sku] ?? 0) > 0;
  });
}

export function isEquipmentOrderComplete(
  lines: Array<Pick<EquipmentOrderLine, "toOrderQty">>
): boolean {
  return lines.every((line) => line.toOrderQty === 0);
}

export function isEquipmentLinePrepared(line: EquipmentLineStock): boolean {
  return (
    line.toOrderQty === 0 &&
    (line.fulfilledFromStockQty >= line.quantity ||
      (line.reservedQty === 0 && line.fulfilledFromStockQty === 0))
  );
}

export function isEquipmentOrderPrepared(
  lines: EquipmentLineStock[]
): boolean {
  return lines.every(isEquipmentLinePrepared);
}

export function equipmentStatusAfterFulfillment(order: {
  status: EquipmentOrderStatus;
  lines: EquipmentLineStock[];
}): EquipmentOrderStatus {
  if (!isEquipmentOrderPrepared(order.lines)) {
    return order.status === "submitted" ? "preparing" : order.status;
  }
  if (order.status === "submitted" || order.status === "preparing") {
    return "ready";
  }
  return order.status;
}

export function equipmentHandoverBlock(params: {
  status: EquipmentOrderStatus;
  lines: EquipmentLineStock[];
}): string | null {
  if (params.status !== "ready" && params.status !== "delivered") {
    return null;
  }
  if (!isEquipmentOrderComplete(params.lines)) {
    return EQUIPMENT_ORDER_INCOMPLETE_MESSAGE;
  }
  if (!isEquipmentOrderPrepared(params.lines)) {
    return EQUIPMENT_ORDER_UNPICKED_MESSAGE;
  }
  return null;
}
