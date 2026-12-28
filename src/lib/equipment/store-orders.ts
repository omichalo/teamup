import { FieldValue, type Firestore, type Transaction } from "firebase-admin/firestore";
import { EQUIPMENT_ORDERS_COLLECTION } from "./collections";
import { computeOrderLines, orderTotalCents } from "./cart";
import type { EquipmentCartItemInput } from "./cart";
import { serializeOrder } from "./serialize";
import { listEquipmentProducts } from "./store-products";
import { listStockRecords, sellableQty, readStockForTransaction, writeStockMutations, type StockMutation } from "./store-stock";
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

export async function readOrderForTransaction(db: Firestore, tx: Transaction, id: string): Promise<EquipmentOrder> {
  const snap = await tx.get(db.collection(EQUIPMENT_ORDERS_COLLECTION).doc(id));
  if (!snap.exists) throw new Error("Commande introuvable");
  return serializeOrder(snap.id, snap.data() ?? {});
}

export function patchOrderInTransaction(
  db: Firestore, tx: Transaction, current: EquipmentOrder, patch: Partial<EquipmentOrder>
): EquipmentOrder {
  const updatedAt = new Date().toISOString();
  tx.update(db.collection(EQUIPMENT_ORDERS_COLLECTION).doc(current.id), {
    ...patch, updatedAt, updatedAtServer: FieldValue.serverTimestamp(),
  });
  return { ...current, ...patch, updatedAt };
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

  const mutations: StockMutation[] = lines.filter((line) => line.reservedQty > 0).map((line) => ({
    productId: line.productId, variantId: line.variantId, kind: "reserve",
    quantity: line.reservedQty, reason: `Réservation ${order.orderNumber}`,
    actorUid: params.placedByUid, orderId: order.id,
  }));
  await params.db.runTransaction(async (tx) => {
    const records = await readStockForTransaction(params.db, tx, mutations);
    writeStockMutations(params.db, tx, records, mutations);
    tx.set(ref, { ...order, updatedAtServer: FieldValue.serverTimestamp() });
  });
  return order;
}

function orderStockMovement(
  order: EquipmentOrder, line: EquipmentOrderLine, actorUid: string,
  kind: StockMutation["kind"], quantity: number, reason: string
): StockMutation {
  return {
    productId: line.productId, variantId: line.variantId, kind, quantity,
    reason: `${reason} ${order.orderNumber}`, actorUid, orderId: order.id,
  };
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
  memberCancellationOnly?: boolean;
}): Promise<EquipmentOrder> {
  return params.db.runTransaction(async (tx) => {
    const current = await readOrderForTransaction(params.db, tx, params.order.id);
    if (!canTransitionOrderStatus(current.status, params.status)) {
      throw new Error("Transition de statut impossible");
    }
    const handoverBlock = equipmentHandoverBlock({ status: params.status, lines: current.lines });
    if (handoverBlock) throw new Error(handoverBlock);
    if (params.status === "cancelled") {
      if (params.memberCancellationOnly && (current.status !== "submitted" || current.paymentStatus !== "unpaid")) {
        throw new Error("Cette commande ne peut plus être annulée par l’adhérent");
      }
      if (current.stripeCheckoutSessionId !== params.order.stripeCheckoutSessionId) {
        throw new Error("Le paiement a changé, rechargez la commande avant de l’annuler");
      }
      const mutations: StockMutation[] = [];
      for (const line of current.lines) {
        const remaining = remainingReservedFromStock(line);
        if (remaining > 0) mutations.push(orderStockMovement(current, line, params.actorUid, "release", remaining, "Annulation"));
        if (line.fulfilledFromStockQty > 0) mutations.push(orderStockMovement(current, line, params.actorUid, "inbound", line.fulfilledFromStockQty, "Retour en stock"));
      }
      const records = await readStockForTransaction(params.db, tx, mutations);
      writeStockMutations(params.db, tx, records, mutations);
    }
    return patchOrderInTransaction(params.db, tx, current, {
      status: params.status,
      paymentStatus: params.status === "cancelled" && current.paymentStatus === "unpaid" ? "cancelled" : current.paymentStatus,
    });
  });
}

function requireOpenOrder(order: EquipmentOrder): void {
  if (order.status === "cancelled" || order.status === "delivered") {
    throw new Error("Cette commande ne peut plus être préparée");
  }
}

export async function takeEquipmentOrderFromStock(params: {
  db: Firestore;
  order: EquipmentOrder;
  actorUid: string;
}): Promise<EquipmentOrder> {
  return params.db.runTransaction(async (tx) => {
    const current = await readOrderForTransaction(params.db, tx, params.order.id);
    requireOpenOrder(current);
    const mutations: StockMutation[] = [];
    const lines = current.lines.map((line) => {
      const qty = remainingReservedFromStock(line);
      if (qty <= 0) return line;
      mutations.push(orderStockMovement(current, line, params.actorUid, "outbound", qty, "Pris en stock"));
      return { ...line, fulfilledFromStockQty: line.fulfilledFromStockQty + qty };
    });
    const records = await readStockForTransaction(params.db, tx, mutations);
    writeStockMutations(params.db, tx, records, mutations);
    return patchOrderInTransaction(params.db, tx, current, { lines, status: equipmentStatusAfterFulfillment({ ...current, lines }) });
  });
}

export async function fulfillWaitingEquipmentLines(params: {
  db: Firestore;
  order: EquipmentOrder;
  actorUid: string;
}): Promise<EquipmentOrder> {
  return params.db.runTransaction(async (tx) => {
    const current = await readOrderForTransaction(params.db, tx, params.order.id);
    requireOpenOrder(current);
    const records = await readStockForTransaction(params.db, tx, current.lines.filter((line) => line.toOrderQty > 0));
    const remaining = new Map([...records].map(([key, record]) => [key, sellableQty(record)]));
    const mutations: StockMutation[] = [];
    const lines = current.lines.map((line) => {
      const sku = stockSku(line.productId, line.variantId);
      const qty = Math.min(line.toOrderQty, remaining.get(sku) ?? 0);
      if (qty <= 0) return line;
      remaining.set(sku, (remaining.get(sku) ?? 0) - qty);
      mutations.push(
        orderStockMovement(current, line, params.actorUid, "reserve", qty, "Réservation après appro"),
        orderStockMovement(current, line, params.actorUid, "outbound", qty, "Pris en stock après appro")
      );
      return { ...line, reservedQty: line.reservedQty + qty, toOrderQty: line.toOrderQty - qty, fulfilledFromStockQty: line.fulfilledFromStockQty + qty };
    });
    if (mutations.length === 0) throw new Error("Pas encore de stock disponible pour servir cette commande.");
    writeStockMutations(params.db, tx, records, mutations);
    return patchOrderInTransaction(params.db, tx, current, { lines, status: equipmentStatusAfterFulfillment({ ...current, lines }) });
  });
}

export async function markEquipmentOrderPaid(params: {
  db: Firestore;
  order: EquipmentOrder;
  method: EquipmentPaymentMethod;
}): Promise<EquipmentOrder> {
  return params.db.runTransaction(async (tx) => {
    const current = await readOrderForTransaction(params.db, tx, params.order.id);
    if (current.paymentStatus === "paid") return current;
    if (current.status === "cancelled") throw new Error("Commande annulée");
    if (current.stripeCheckoutSessionId !== params.order.stripeCheckoutSessionId) {
      throw new Error("Le paiement a changé, rechargez la commande");
    }
    return patchOrderInTransaction(params.db, tx, current, {
      paymentStatus: "paid", paymentMethod: params.method, paidAt: current.paidAt ?? new Date().toISOString(),
    });
  });
}

export async function setEquipmentOrderCheckoutSession(
  db: Firestore, order: EquipmentOrder, sessionId: string
): Promise<EquipmentOrder> {
  return db.runTransaction(async (tx) => {
    const current = await readOrderForTransaction(db, tx, order.id);
    if (current.status === "cancelled" || current.paymentStatus !== "unpaid" ||
        current.stripeCheckoutSessionId !== order.stripeCheckoutSessionId) {
      throw new Error("La commande ou son paiement a changé");
    }
    return patchOrderInTransaction(db, tx, current, { stripeCheckoutSessionId: sessionId });
  });
}

export async function setEquipmentOrderInvoiceSnapshot(
  db: Firestore, order: EquipmentOrder, invoiceSnapshot: EquipmentInvoiceSnapshot
): Promise<EquipmentOrder> {
  return db.runTransaction(async (tx) => {
    const current = await readOrderForTransaction(db, tx, order.id);
    if (current.invoiceSnapshot) return current;
    if (current.invoiceNumber !== order.invoiceNumber) throw new Error("La facture a changé");
    return patchOrderInTransaction(db, tx, current, {
      invoiceSnapshot, invoiceIssuedAt: current.invoiceIssuedAt ?? invoiceSnapshot.issuedAt,
    });
  });
}

export async function setEquipmentOrderPickupSite(params: {
  db: Firestore;
  order: EquipmentOrder;
  pickupSiteId: string;
  pickupSiteLabel: string;
}): Promise<EquipmentOrder> {
  return params.db.runTransaction(async (tx) => {
    const current = await readOrderForTransaction(params.db, tx, params.order.id);
    if (current.status === "delivered" || current.status === "cancelled") throw new Error("Le site de retrait ne peut plus être modifié");
    return patchOrderInTransaction(params.db, tx, current, { pickupSiteId: params.pickupSiteId, pickupSiteLabel: params.pickupSiteLabel });
  });
}
