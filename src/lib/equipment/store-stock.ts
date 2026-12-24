import { FieldValue, type Firestore, type Transaction } from "firebase-admin/firestore";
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

export type StockMutation = {
  productId: string;
  variantId: string;
  kind: EquipmentStockMovementKind;
  quantity: number;
  reason: string;
  actorUid: string;
  orderId?: string | null;
  supplierOrderId?: string | null;
};

type StockKey = Pick<StockMutation, "productId" | "variantId">;

export async function readStockForTransaction(
  db: Firestore,
  tx: Transaction,
  keys: StockKey[]
): Promise<Map<string, EquipmentStockRecord>> {
  const unique = new Map(keys.map((key) => [stockSku(key.productId, key.variantId), key]));
  const records = new Map<string, EquipmentStockRecord>();
  // All reads must precede all writes in a Firestore transaction.
  for (const [sku, key] of unique) {
    const snap = await tx.get(db.collection(EQUIPMENT_STOCK_COLLECTION).doc(sku));
    records.set(sku, snap.exists ? serializeStock(snap.id, snap.data() ?? {}) : {
      sku, productId: key.productId, variantId: key.variantId, available: 0, reserved: 0, updatedAt: new Date().toISOString(),
    });
  }
  return records;
}

export function nextStockRecord(
  current: EquipmentStockRecord,
  mutation: StockMutation
): EquipmentStockRecord {
  if (!Number.isInteger(mutation.quantity) ||
      (mutation.kind === "adjust" ? mutation.quantity === 0 : mutation.quantity <= 0)) {
    throw new Error("Quantité invalide");
  }
  let { available, reserved } = current;
  const qty = mutation.quantity;
  switch (mutation.kind) {
    case "inbound":
      available += qty;
      break;
    case "adjust":
      available += qty;
      if (available < reserved) {
        throw new Error("Le stock compté est inférieur aux réservations. Régularisez les commandes concernées.");
      }
      break;
    case "outbound":
      if (available < qty || reserved < qty) throw new Error("Stock réservé insuffisant");
      available -= qty;
      reserved -= qty;
      break;
    case "reserve":
      if (available - reserved < qty) throw new Error("Stock insuffisant pour réserver");
      reserved += qty;
      break;
    case "release":
      if (reserved < qty) throw new Error("Réservation insuffisante");
      reserved -= qty;
      break;
  }
  return { ...current, available, reserved, updatedAt: new Date().toISOString() };
}

/** Apply a sequence of movements to records read by the same transaction. */
export function writeStockMutations(
  db: Firestore,
  tx: Transaction,
  records: Map<string, EquipmentStockRecord>,
  mutations: StockMutation[]
): void {
  for (const mutation of mutations) {
    const sku = stockSku(mutation.productId, mutation.variantId);
    const current = records.get(sku);
    if (!current) throw new Error("Stock non lu dans la transaction");
    const next = nextStockRecord(current, mutation);
    records.set(sku, next);
    tx.set(db.collection(EQUIPMENT_STOCK_COLLECTION).doc(sku), {
      ...next, updatedAtServer: FieldValue.serverTimestamp(),
    });
    tx.set(db.collection(EQUIPMENT_STOCK_MOVEMENTS_COLLECTION).doc(), {
      sku,
      productId: mutation.productId,
      variantId: mutation.variantId,
      kind: mutation.kind,
      quantity: mutation.quantity,
      reason: mutation.reason,
      orderId: mutation.orderId ?? null,
      supplierOrderId: mutation.supplierOrderId ?? null,
      actorUid: mutation.actorUid,
      createdAt: next.updatedAt,
    });
  }
}

export async function applyStockMutation(
  db: Firestore,
  mutation: StockMutation
): Promise<EquipmentStockRecord> {
  const sku = stockSku(mutation.productId, mutation.variantId);
  return db.runTransaction(async (tx) => {
    const records = await readStockForTransaction(db, tx, [mutation]);
    writeStockMutations(db, tx, records, [mutation]);
    return records.get(sku)!;
  });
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
  const sku = stockSku(params.productId, params.variantId);
  return db.runTransaction(async (tx) => {
    const records = await readStockForTransaction(db, tx, [params]);
    const current = records.get(sku)!;
    const delta = params.available - current.available;
    if (delta === 0) return current;
    writeStockMutations(db, tx, records, [{
      ...params, kind: "adjust", quantity: delta,
    }]);
    return records.get(sku)!;
  });
}
