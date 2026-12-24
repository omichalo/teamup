import { FieldValue, type Firestore } from "firebase-admin/firestore";
import {
  EQUIPMENT_STOCK_COLLECTION,
  EQUIPMENT_STOCK_MOVEMENTS_COLLECTION,
} from "./collections";
import { serializeMovement, serializeStock } from "./serialize";
import type {
  EquipmentStockMovement,
  EquipmentStockMovementKind,
  EquipmentStockRecord,
} from "./types";
import { stockSku } from "./variants";

export function sellableQty(record: EquipmentStockRecord | null): number {
  if (!record) return 0;
  return Math.max(0, record.available - record.reserved);
}

export async function getStockRecord(
  db: Firestore,
  productId: string,
  variantId: string
): Promise<EquipmentStockRecord | null> {
  const sku = stockSku(productId, variantId);
  const snap = await db.collection(EQUIPMENT_STOCK_COLLECTION).doc(sku).get();
  if (!snap.exists) return null;
  return serializeStock(snap.id, snap.data() ?? {});
}

export async function listStockRecords(
  db: Firestore
): Promise<EquipmentStockRecord[]> {
  const snap = await db.collection(EQUIPMENT_STOCK_COLLECTION).get();
  return snap.docs
    .map((doc) => serializeStock(doc.id, doc.data()))
    .sort((a, b) => a.sku.localeCompare(b.sku));
}

export async function listStockByProduct(
  db: Firestore
): Promise<Record<string, Record<string, number>>> {
  const records = await listStockRecords(db);
  const result: Record<string, Record<string, number>> = {};
  for (const record of records) {
    const qty = sellableQty(record);
    if (!result[record.productId]) result[record.productId] = {};
    result[record.productId][record.variantId] = qty;
  }
  return result;
}

export async function listStockMovements(
  db: Firestore,
  limit = 80
): Promise<EquipmentStockMovement[]> {
  const snap = await db
    .collection(EQUIPMENT_STOCK_MOVEMENTS_COLLECTION)
    .orderBy("createdAt", "desc")
    .limit(limit)
    .get();
  return snap.docs.map((doc) => serializeMovement(doc.id, doc.data()));
}

type StockMutation = {
  productId: string;
  variantId: string;
  kind: EquipmentStockMovementKind;
  quantity: number;
  reason: string;
  actorUid: string;
  orderId?: string | null;
  supplierOrderId?: string | null;
};

export async function applyStockMutation(
  db: Firestore,
  mutation: StockMutation
): Promise<EquipmentStockRecord> {
  if (!Number.isInteger(mutation.quantity) || mutation.quantity <= 0) {
    throw new Error("Quantité invalide");
  }
  const sku = stockSku(mutation.productId, mutation.variantId);
  const stockRef = db.collection(EQUIPMENT_STOCK_COLLECTION).doc(sku);
  const movementRef = db.collection(EQUIPMENT_STOCK_MOVEMENTS_COLLECTION).doc();
  const now = new Date().toISOString();

  await db.runTransaction(async (tx) => {
    const snap = await tx.get(stockRef);
    const current = snap.exists
      ? serializeStock(snap.id, snap.data() ?? {})
      : {
          sku,
          productId: mutation.productId,
          variantId: mutation.variantId,
          available: 0,
          reserved: 0,
          updatedAt: now,
        };

    let available = current.available;
    let reserved = current.reserved;
    if (mutation.kind === "inbound" || mutation.kind === "adjust") {
      available += mutation.quantity;
    } else if (mutation.kind === "outbound") {
      if (available < mutation.quantity) {
        throw new Error("Stock insuffisant");
      }
      available -= mutation.quantity;
      reserved = Math.max(0, reserved - mutation.quantity);
    } else if (mutation.kind === "reserve") {
      if (available - reserved < mutation.quantity) {
        throw new Error("Stock insuffisant pour réserver");
      }
      reserved += mutation.quantity;
    } else if (mutation.kind === "release") {
      reserved = Math.max(0, reserved - mutation.quantity);
    }

    tx.set(stockRef, {
      productId: mutation.productId,
      variantId: mutation.variantId,
      available,
      reserved,
      updatedAt: now,
      updatedAtServer: FieldValue.serverTimestamp(),
    });
    tx.set(movementRef, {
      sku,
      productId: mutation.productId,
      variantId: mutation.variantId,
      kind: mutation.kind,
      quantity: mutation.quantity,
      reason: mutation.reason,
      orderId: mutation.orderId ?? null,
      supplierOrderId: mutation.supplierOrderId ?? null,
      actorUid: mutation.actorUid,
      createdAt: now,
    });
  });

  const saved = await getStockRecord(db, mutation.productId, mutation.variantId);
  if (!saved) throw new Error("Stock introuvable après mouvement");
  return saved;
}

export async function setStockAvailable(
  db: Firestore,
  params: {
    productId: string;
    variantId: string;
    available: number;
    actorUid: string;
    reason: string;
  }
): Promise<EquipmentStockRecord> {
  if (!Number.isInteger(params.available) || params.available < 0) {
    throw new Error("Stock invalide");
  }
  const current = await getStockRecord(db, params.productId, params.variantId);
  const previous = current?.available ?? 0;
  const delta = params.available - previous;
  if (delta === 0) {
    return (
      current ?? {
        sku: stockSku(params.productId, params.variantId),
        productId: params.productId,
        variantId: params.variantId,
        available: 0,
        reserved: 0,
        updatedAt: new Date().toISOString(),
      }
    );
  }
  if (delta > 0) {
    return applyStockMutation(db, {
      productId: params.productId,
      variantId: params.variantId,
      kind: "inbound",
      quantity: delta,
      reason: params.reason,
      actorUid: params.actorUid,
    });
  }
  return applyStockMutation(db, {
    productId: params.productId,
    variantId: params.variantId,
    kind: "outbound",
    quantity: Math.abs(delta),
    reason: params.reason,
    actorUid: params.actorUid,
  });
}
