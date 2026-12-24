import { FieldValue, type Firestore } from "firebase-admin/firestore";
import { EQUIPMENT_SUPPLIER_ORDERS_COLLECTION } from "./collections";
import { serializeSupplierOrder } from "./serialize";
import { applyEquipmentReceiptDispatch } from "./dispatch-receipt";
import { applyStockMutation } from "./store-stock";
import {
  DEFAULT_EQUIPMENT_PARTNER_ID,
  equipmentPartnerLabel,
  type EquipmentPartnerId,
} from "./partners";
import {
  applyReceivedQuantities,
  receivedLinesForStock,
  todayIsoDate,
  withSupplierLineDefaults,
  type EquipmentSupplierReceivedLine,
} from "./supplier-lot";
import type {
  EquipmentSupplierLine,
  EquipmentSupplierOrder,
  EquipmentSupplierStatus,
} from "./types";

export async function listEquipmentSupplierOrders(
  db: Firestore
): Promise<EquipmentSupplierOrder[]> {
  const snap = await db.collection(EQUIPMENT_SUPPLIER_ORDERS_COLLECTION).get();
  return snap.docs
    .map((doc) => serializeSupplierOrder(doc.id, doc.data()))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function getEquipmentSupplierOrder(
  db: Firestore,
  id: string
): Promise<EquipmentSupplierOrder | null> {
  const snap = await db
    .collection(EQUIPMENT_SUPPLIER_ORDERS_COLLECTION)
    .doc(id)
    .get();
  if (!snap.exists) return null;
  return serializeSupplierOrder(snap.id, snap.data() ?? {});
}

export async function createEquipmentSupplierOrder(
  db: Firestore,
  params: {
    lines: EquipmentSupplierLine[];
    notes: string;
    partnerId?: EquipmentPartnerId;
  }
): Promise<EquipmentSupplierOrder> {
  const now = new Date().toISOString();
  const ref = db.collection(EQUIPMENT_SUPPLIER_ORDERS_COLLECTION).doc();
  const order: EquipmentSupplierOrder = {
    id: ref.id,
    partnerId: params.partnerId ?? DEFAULT_EQUIPMENT_PARTNER_ID,
    status: "draft",
    lines: params.lines.map((line) => withSupplierLineDefaults(line)),
    notes: params.notes,
    partnerOrderNumber: null,
    orderedAt: null,
    dispatch: null,
    createdAt: now,
    updatedAt: now,
    receivedAt: null,
  };
  await ref.set({ ...order, updatedAtServer: FieldValue.serverTimestamp() });
  return order;
}

export async function updateEquipmentSupplierStatus(params: {
  db: Firestore;
  order: EquipmentSupplierOrder;
  status: EquipmentSupplierStatus;
  actorUid: string;
  appBaseUrl?: string;
  orderedAt?: string;
  partnerOrderNumber?: string;
  receivedLines?: EquipmentSupplierReceivedLine[];
}): Promise<EquipmentSupplierOrder> {
  if (params.order.status === "received" || params.order.status === "cancelled") {
    throw new Error("Ce lot ne peut plus être modifié");
  }
  const now = new Date().toISOString();
  let lines = params.order.lines.map((line) => withSupplierLineDefaults(line));
  let partnerOrderNumber = params.order.partnerOrderNumber;
  let orderedAt = params.order.orderedAt;
  if (params.status === "ordered") {
    const nextNumber = params.partnerOrderNumber?.trim() ?? "";
    if (!nextNumber) {
      throw new Error("Indique le numéro de commande RG Sport.");
    }
    partnerOrderNumber = nextNumber;
    orderedAt = params.orderedAt ?? todayIsoDate();
  }
  if (params.status === "received") {
    lines = applyReceivedQuantities(lines, params.receivedLines);
    const received = receivedLinesForStock(lines);
    if (received.length === 0) {
      throw new Error("Indique au moins un article reçu.");
    }
    for (const line of received) {
      await applyStockMutation(params.db, {
        productId: line.productId,
        variantId: line.variantId,
        kind: "inbound",
        quantity: line.quantity,
        reason: `Réception achat ${equipmentPartnerLabel(params.order.partnerId) ?? "partenaire"}`,
        actorUid: params.actorUid,
        supplierOrderId: params.order.id,
      });
    }
  }
  const dispatch =
    params.status === "received"
      ? await applyEquipmentReceiptDispatch({
          db: params.db,
          received: receivedLinesForStock(lines),
          actorUid: params.actorUid,
          ...(params.appBaseUrl ? { appBaseUrl: params.appBaseUrl } : {}),
        })
      : params.order.dispatch;
  const next: EquipmentSupplierOrder = {
    ...params.order,
    status: params.status,
    lines,
    partnerOrderNumber,
    orderedAt,
    dispatch,
    updatedAt: now,
    receivedAt: params.status === "received" ? now : params.order.receivedAt,
  };
  await params.db
    .collection(EQUIPMENT_SUPPLIER_ORDERS_COLLECTION)
    .doc(params.order.id)
    .set(
      { ...next, updatedAtServer: FieldValue.serverTimestamp() },
      { merge: true }
    );
  return next;
}

export function collectToOrderLines(
  orders: Array<{
    status: string;
    lines: Array<{
      productId: string;
      variantId: string;
      name: string;
      variantLabel: string;
      toOrderQty: number;
    }>;
  }>,
  options?: {
    openLots?: Array<{
      status: string;
      lines: Array<{ productId: string; variantId: string; quantity: number }>;
    }>;
    sellableBySku?: Record<string, number>;
  }
): EquipmentSupplierLine[] {
  const map = new Map<string, EquipmentSupplierLine>();
  for (const order of orders) {
    if (order.status === "cancelled" || order.status === "delivered") continue;
    for (const line of order.lines) {
      if (line.toOrderQty <= 0) continue;
      const key = `${line.productId}__${line.variantId}`;
      const current = map.get(key);
      if (current) {
        current.quantity += line.toOrderQty;
      } else {
        map.set(key, {
          productId: line.productId,
          variantId: line.variantId,
          name: line.name,
          variantLabel: line.variantLabel,
          quantity: line.toOrderQty,
          partnerSku: null,
          receivedQty: null,
        });
      }
    }
  }
  for (const lot of options?.openLots ?? []) {
    if (lot.status !== "draft" && lot.status !== "ordered") continue;
    for (const line of lot.lines) {
      const key = `${line.productId}__${line.variantId}`;
      const current = map.get(key);
      if (!current) continue;
      current.quantity -= line.quantity;
    }
  }
  const remaining: EquipmentSupplierLine[] = [];
  for (const line of map.values()) {
    const sku = `${line.productId}__${line.variantId}`;
    const sellable = options?.sellableBySku?.[sku] ?? 0;
    const quantity = Math.max(0, line.quantity - sellable);
    if (quantity > 0) remaining.push({ ...line, quantity });
  }
  return remaining;
}
