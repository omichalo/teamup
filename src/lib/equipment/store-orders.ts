import { FieldValue, type Firestore } from "firebase-admin/firestore";
import { EQUIPMENT_ORDERS_COLLECTION } from "./collections";
import { computeOrderLines, orderTotalCents } from "./cart";
import type { EquipmentCartItemInput } from "./cart";
import { serializeOrder } from "./serialize";
import { listEquipmentProducts } from "./store-products";
import { applyStockMutation, listStockRecords, sellableQty } from "./store-stock";
import type {
  EquipmentInvoiceSnapshot,
  EquipmentOrder,
  EquipmentOrderLine,
  EquipmentOrderStatus,
  EquipmentPaymentMethod,
  EquipmentPaymentMode,
} from "./types";
import { stockSku } from "./variants";
import {
  equipmentHandoverBlock,
  equipmentStatusAfterFulfillment,
  remainingReservedFromStock,
} from "./order-complete";
import { canTransitionOrderStatus } from "./order-status";
import type { EquipmentBeneficiary } from "./resolve-beneficiary";

export async function getEquipmentOrder(
  db: Firestore,
  orderId: string
): Promise<EquipmentOrder | null> {
  const snap = await db.collection(EQUIPMENT_ORDERS_COLLECTION).doc(orderId).get();
  if (!snap.exists) return null;
  return serializeOrder(snap.id, snap.data() ?? {});
}

export async function listEquipmentOrders(
  db: Firestore,
  filter?: { uid?: string }
): Promise<EquipmentOrder[]> {
  const snap = await db.collection(EQUIPMENT_ORDERS_COLLECTION).get();
  const orders = snap.docs.map((doc) => serializeOrder(doc.id, doc.data()));
  const filtered = filter?.uid
    ? orders.filter(
        (order) =>
          order.placedByUid === filter.uid || order.beneficiaryUid === filter.uid
      )
    : orders;
  return filtered.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

function sellableMap(
  records: Awaited<ReturnType<typeof listStockRecords>>
): Record<string, number> {
  const map: Record<string, number> = {};
  for (const record of records) {
    map[record.sku] = sellableQty(record);
  }
  return map;
}

export async function saveEquipmentOrder(
  db: Firestore,
  order: EquipmentOrder
): Promise<EquipmentOrder> {
  return writeOrder(db, order);
}

async function writeOrder(
  db: Firestore,
  order: EquipmentOrder
): Promise<EquipmentOrder> {
  await db.collection(EQUIPMENT_ORDERS_COLLECTION).doc(order.id).set({
    ...order,
    updatedAtServer: FieldValue.serverTimestamp(),
  });
  return order;
}

export async function createEquipmentOrder(params: {
  db: Firestore;
  items: EquipmentCartItemInput[];
  paymentMode: EquipmentPaymentMode;
  notes: string;
  beneficiary: EquipmentBeneficiary;
  placedByUid: string;
  placedByRole: string;
  placedByName: string;
  pickupSiteId: string;
  pickupSiteLabel: string;
}): Promise<EquipmentOrder> {
  const [products, stock] = await Promise.all([
    listEquipmentProducts(params.db, { includeInactive: false }),
    listStockRecords(params.db),
  ]);
  const lines = computeOrderLines({
    products,
    items: params.items,
    sellableBySku: sellableMap(stock),
  });
  const now = new Date().toISOString();
  const ref = params.db.collection(EQUIPMENT_ORDERS_COLLECTION).doc();
  const order: EquipmentOrder = {
    id: ref.id,
    orderNumber: `EQ-${now.slice(0, 10).replace(/-/g, "")}-${ref.id.slice(0, 4).toUpperCase()}`,
    beneficiaryRegistrationId: params.beneficiary.registrationId,
    beneficiaryUid: params.beneficiary.uid,
    beneficiaryName: params.beneficiary.name,
    beneficiaryEmail: params.beneficiary.email,
    placedByUid: params.placedByUid,
    placedByRole: params.placedByRole,
    placedByName: params.placedByName,
    lines,
    totalCents: orderTotalCents(lines),
    status: "submitted",
    paymentStatus: "unpaid",
    paymentMode: params.paymentMode,
    paymentMethod: null,
    invoiceNumber: null,
    invoiceIssuedAt: null,
    invoiceSnapshot: null,
    receiptNumber: null,
    receiptIssuedAt: null,
    paidAt: null,
    creditNoteNumber: null,
    creditNoteIssuedAt: null,
    stripeCheckoutSessionId: null,
    pickupSiteId: params.pickupSiteId,
    pickupSiteLabel: params.pickupSiteLabel,
    notes: params.notes,
    createdAt: now,
    updatedAt: now,
  };

  const reserved: EquipmentOrderLine[] = [];
  try {
    for (const line of lines) {
      if (line.reservedQty <= 0) continue;
      await applyStockMutation(params.db, {
        productId: line.productId,
        variantId: line.variantId,
        kind: "reserve",
        quantity: line.reservedQty,
        reason: `Réservation ${order.orderNumber}`,
        actorUid: params.placedByUid,
        orderId: order.id,
      });
      reserved.push(line);
    }
    await ref.set({ ...order, updatedAtServer: FieldValue.serverTimestamp() });
  } catch (error) {
    for (const line of reserved) {
      await applyStockMutation(params.db, {
        productId: line.productId,
        variantId: line.variantId,
        kind: "release",
        quantity: line.reservedQty,
        reason: `Libération après échec ${order.orderNumber}`,
        actorUid: params.placedByUid,
        orderId: order.id,
      });
    }
    throw error;
  }

  return order;
}

async function releaseOrderReservations(
  db: Firestore,
  order: EquipmentOrder,
  actorUid: string
): Promise<void> {
  for (const line of order.lines) {
    const remaining = remainingReservedFromStock(line);
    if (remaining <= 0) continue;
    await applyStockMutation(db, {
      productId: line.productId,
      variantId: line.variantId,
      kind: "release",
      quantity: remaining,
      reason: `Annulation ${order.orderNumber}`,
      actorUid,
      orderId: order.id,
    });
  }
}

async function restockPickedLines(
  db: Firestore,
  order: EquipmentOrder,
  actorUid: string
): Promise<void> {
  for (const line of order.lines) {
    if (line.fulfilledFromStockQty <= 0) continue;
    await applyStockMutation(db, {
      productId: line.productId,
      variantId: line.variantId,
      kind: "inbound",
      quantity: line.fulfilledFromStockQty,
      reason: `Retour en stock ${order.orderNumber}`,
      actorUid,
      orderId: order.id,
    });
  }
}

export function pickedStockReturns(
  order: EquipmentOrder
): Array<{ productId: string; variantId: string; quantity: number }> {
  return order.lines
    .filter((line) => line.fulfilledFromStockQty > 0)
    .map((line) => ({
      productId: line.productId,
      variantId: line.variantId,
      quantity: line.fulfilledFromStockQty,
    }));
}

export async function updateEquipmentOrderStatus(params: {
  db: Firestore;
  order: EquipmentOrder;
  status: EquipmentOrderStatus;
  actorUid: string;
}): Promise<EquipmentOrder> {
  if (!canTransitionOrderStatus(params.order.status, params.status)) {
    throw new Error("Transition de statut impossible");
  }
  const handoverBlock = equipmentHandoverBlock({
    status: params.status,
    lines: params.order.lines,
  });
  if (handoverBlock) {
    throw new Error(handoverBlock);
  }
  if (params.status === "cancelled") {
    await releaseOrderReservations(params.db, params.order, params.actorUid);
    await restockPickedLines(params.db, params.order, params.actorUid);
  }
  const next: EquipmentOrder = {
    ...params.order,
    status: params.status,
    paymentStatus:
      params.status === "cancelled" && params.order.paymentStatus === "unpaid"
        ? "cancelled"
        : params.order.paymentStatus,
    updatedAt: new Date().toISOString(),
  };
  return writeOrder(params.db, next);
}

function patchLine(
  lines: EquipmentOrderLine[],
  lineId: string,
  patch: Partial<EquipmentOrderLine>
): EquipmentOrderLine[] {
  return lines.map((line) => (line.id === lineId ? { ...line, ...patch } : line));
}

export async function takeEquipmentOrderFromStock(params: {
  db: Firestore;
  order: EquipmentOrder;
  actorUid: string;
}): Promise<EquipmentOrder> {
  let lines = params.order.lines;
  for (const line of params.order.lines) {
    const qty = remainingReservedFromStock(line);
    if (qty <= 0) continue;
    await applyStockMutation(params.db, {
      productId: line.productId,
      variantId: line.variantId,
      kind: "outbound",
      quantity: qty,
      reason: `Pris en stock ${params.order.orderNumber}`,
      actorUid: params.actorUid,
      orderId: params.order.id,
    });
    lines = patchLine(lines, line.id, {
      fulfilledFromStockQty: line.fulfilledFromStockQty + qty,
    });
  }
  const next = {
    ...params.order,
    lines,
  };
  return writeOrder(params.db, {
    ...next,
    status: equipmentStatusAfterFulfillment(next),
    updatedAt: new Date().toISOString(),
  });
}

export async function fulfillWaitingEquipmentLines(params: {
  db: Firestore;
  order: EquipmentOrder;
  actorUid: string;
}): Promise<EquipmentOrder> {
  const stock = await listStockRecords(params.db);
  const sellable = sellableMap(stock);
  let lines = params.order.lines;
  let served = 0;
  for (const line of params.order.lines) {
    const remaining = line.toOrderQty;
    if (remaining <= 0) continue;
    const sku = stockSku(line.productId, line.variantId);
    const qty = Math.min(remaining, sellable[sku] ?? 0);
    if (qty <= 0) continue;
    await applyStockMutation(params.db, {
      productId: line.productId,
      variantId: line.variantId,
      kind: "reserve",
      quantity: qty,
      reason: `Réservation après appro ${params.order.orderNumber}`,
      actorUid: params.actorUid,
      orderId: params.order.id,
    });
    await applyStockMutation(params.db, {
      productId: line.productId,
      variantId: line.variantId,
      kind: "outbound",
      quantity: qty,
      reason: `Pris en stock après appro ${params.order.orderNumber}`,
      actorUid: params.actorUid,
      orderId: params.order.id,
    });
    lines = patchLine(lines, line.id, {
      reservedQty: line.reservedQty + qty,
      toOrderQty: remaining - qty,
      fulfilledFromStockQty: line.fulfilledFromStockQty + qty,
    });
    sellable[sku] = (sellable[sku] ?? 0) - qty;
    served += qty;
  }
  if (served <= 0) {
    throw new Error(
      "Pas encore de stock disponible pour servir cette commande."
    );
  }
  const next = {
    ...params.order,
    lines,
  };
  return writeOrder(params.db, {
    ...next,
    status: equipmentStatusAfterFulfillment(next),
    updatedAt: new Date().toISOString(),
  });
}

export async function markEquipmentOrderPaid(params: {
  db: Firestore;
  order: EquipmentOrder;
  method: EquipmentPaymentMethod;
  stripeCheckoutSessionId?: string | null;
}): Promise<EquipmentOrder> {
  if (params.order.paymentStatus === "paid") return params.order;
  if (params.order.status === "cancelled") {
    throw new Error("Commande annulée");
  }
  const now = new Date().toISOString();
  return writeOrder(params.db, {
    ...params.order,
    paymentStatus: "paid",
    paymentMethod: params.method,
    paidAt: params.order.paidAt ?? now,
    stripeCheckoutSessionId:
      params.stripeCheckoutSessionId ?? params.order.stripeCheckoutSessionId,
    updatedAt: now,
  });
}

export async function setEquipmentOrderCheckoutSession(
  db: Firestore,
  order: EquipmentOrder,
  sessionId: string
): Promise<EquipmentOrder> {
  return writeOrder(db, {
    ...order,
    stripeCheckoutSessionId: sessionId,
    updatedAt: new Date().toISOString(),
  });
}

export async function setEquipmentOrderInvoiceSnapshot(
  db: Firestore,
  order: EquipmentOrder,
  invoiceSnapshot: EquipmentInvoiceSnapshot
): Promise<EquipmentOrder> {
  return writeOrder(db, {
    ...order,
    invoiceSnapshot,
    invoiceIssuedAt: order.invoiceIssuedAt ?? invoiceSnapshot.issuedAt,
    updatedAt: new Date().toISOString(),
  });
}

export async function setEquipmentOrderPickupSite(params: {
  db: Firestore;
  order: EquipmentOrder;
  pickupSiteId: string;
  pickupSiteLabel: string;
}): Promise<EquipmentOrder> {
  if (params.order.status === "delivered" || params.order.status === "cancelled") {
    throw new Error("Le site de retrait ne peut plus être modifié");
  }
  return writeOrder(params.db, {
    ...params.order,
    pickupSiteId: params.pickupSiteId,
    pickupSiteLabel: params.pickupSiteLabel,
    updatedAt: new Date().toISOString(),
  });
}
