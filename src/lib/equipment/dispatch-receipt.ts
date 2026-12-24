import type { Firestore } from "firebase-admin/firestore";
import {
  allocateReceiptToOrders,
  buildDispatchSites,
  type EquipmentReceiptAllocation,
} from "./dispatch";
import { settleEquipmentOrderDocuments } from "./settle-documents";
import { listEquipmentOrders, saveEquipmentOrder } from "./store-orders";
import { applyStockMutation } from "./store-stock";
import { equipmentStatusAfterFulfillment } from "./order-complete";
import type { EquipmentDispatchSite, EquipmentOrder } from "./types";

function patchLine(
  order: EquipmentOrder,
  lineId: string,
  quantity: number
): EquipmentOrder {
  return {
    ...order,
    lines: order.lines.map((line) =>
      line.id === lineId
        ? {
            ...line,
            reservedQty: line.reservedQty + quantity,
            toOrderQty: Math.max(0, line.toOrderQty - quantity),
            fulfilledFromStockQty: line.fulfilledFromStockQty + quantity,
          }
        : line
    ),
  };
}

async function applyAllocation(params: {
  db: Firestore;
  order: EquipmentOrder;
  allocation: EquipmentReceiptAllocation;
  actorUid: string;
}): Promise<EquipmentOrder> {
  await applyStockMutation(params.db, {
    productId: params.allocation.productId,
    variantId: params.allocation.variantId,
    kind: "reserve",
    quantity: params.allocation.quantity,
    reason: `Réservation arrivage ${params.order.orderNumber}`,
    actorUid: params.actorUid,
    orderId: params.order.id,
  });
  await applyStockMutation(params.db, {
    productId: params.allocation.productId,
    variantId: params.allocation.variantId,
    kind: "outbound",
    quantity: params.allocation.quantity,
    reason: `Répartition gymnase ${params.order.orderNumber}`,
    actorUid: params.actorUid,
    orderId: params.order.id,
  });
  return patchLine(params.order, params.allocation.lineId, params.allocation.quantity);
}

export async function applyEquipmentReceiptDispatch(params: {
  db: Firestore;
  received: Array<{ productId: string; variantId: string; quantity: number }>;
  actorUid: string;
  appBaseUrl?: string;
}): Promise<EquipmentDispatchSite[]> {
  const orders = await listEquipmentOrders(params.db);
  const allocations = allocateReceiptToOrders(orders, params.received);
  const dispatch = buildDispatchSites(orders, allocations);
  const byOrder = new Map<string, EquipmentReceiptAllocation[]>();
  for (const allocation of allocations) {
    const current = byOrder.get(allocation.orderId) ?? [];
    current.push(allocation);
    byOrder.set(allocation.orderId, current);
  }
  for (const [orderId, orderAllocations] of byOrder) {
    const current = orders.find((order) => order.id === orderId);
    if (!current) continue;
    let next = current;
    for (const allocation of orderAllocations) {
      next = await applyAllocation({
        db: params.db,
        order: next,
        allocation,
        actorUid: params.actorUid,
      });
    }
    const nextStatus = equipmentStatusAfterFulfillment(next);
    const saved = await saveEquipmentOrder(params.db, {
      ...next,
      status: nextStatus,
      updatedAt: new Date().toISOString(),
    });
    if (
      params.appBaseUrl &&
      current.status !== "ready" &&
      saved.status === "ready"
    ) {
      await settleEquipmentOrderDocuments({
        db: params.db,
        order: saved,
        appBaseUrl: params.appBaseUrl,
        actorUid: params.actorUid,
        sendEmail: true,
        notifyReady: true,
      });
    }
  }
  return dispatch;
}
