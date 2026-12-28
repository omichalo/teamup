import type { Firestore, Transaction } from "firebase-admin/firestore";
import { EQUIPMENT_ORDERS_COLLECTION } from "./collections";
import { allocateReceiptToOrders, buildDispatchSites } from "./dispatch";
import { settleEquipmentOrderDocuments } from "./settle-documents";
import { patchOrderInTransaction } from "./store-orders";
import { readStockForTransaction, writeStockMutations, sellableQty, type StockMutation } from "./store-stock";
import { equipmentStatusAfterFulfillment } from "./order-complete";
import { serializeOrder } from "./serialize";
import { stockSku } from "./variants";
import type { EquipmentDispatchSite, EquipmentOrder, EquipmentStockRecord } from "./types";

type ReceivedLine = { productId: string; variantId: string; quantity: number };
type DispatchResult = { dispatch: EquipmentDispatchSite[]; newlyReady: EquipmentOrder[] };

/** Read and apply receipt allocation, stock movements and order updates atomically.
 * For a supplier receipt, the caller also updates the supplier lot in this transaction.
 */
export async function dispatchReceiptInTransaction(params: {
  db: Firestore;
  tx: Transaction;
  received: ReceivedLine[];
  actorUid: string;
  inbound?: StockMutation[];
}): Promise<DispatchResult> {
  const { db, tx } = params;
  if (params.received.length === 0) return { dispatch: [], newlyReady: [] };
  const orderSnap = await tx.get(db.collection(EQUIPMENT_ORDERS_COLLECTION)
    .where("status", "in", ["submitted", "preparing", "ready"]));
  const orders = orderSnap.docs.map((doc) => serializeOrder(doc.id, doc.data()));
  const records = await readStockForTransaction(db, tx, params.received);
  // Only allocate currently sellable stock plus this receipt, never stock reserved
  // for another order. Multiple lines of the same SKU share the same capacity.
  const capacity = new Map([...records].map(([key, record]) => [key, sellableQty(record)]));
  for (const move of params.inbound ?? []) {
    const sku = stockSku(move.productId, move.variantId);
    capacity.set(sku, (capacity.get(sku) ?? 0) + move.quantity);
  }
  const eligible = params.received.map((line) => {
    const sku = stockSku(line.productId, line.variantId);
    const quantity = Math.min(line.quantity, capacity.get(sku) ?? 0);
    capacity.set(sku, (capacity.get(sku) ?? 0) - quantity);
    return { ...line, quantity };
  });
  const allocations = allocateReceiptToOrders(orders, eligible);
  const dispatch = buildDispatchSites(orders, allocations);
  const mutations: StockMutation[] = [...(params.inbound ?? [])];
  const newlyReady: EquipmentOrder[] = [];
  const patches: Array<{ order: EquipmentOrder; lines: EquipmentOrder["lines"]; status: EquipmentOrder["status"] }> = [];
  for (const order of orders) {
    const assigned = allocations.filter((allocation) => allocation.orderId === order.id);
    if (assigned.length === 0) continue;
    const lines = order.lines.map((line) => {
      const allocation = assigned.find((item) => item.lineId === line.id);
      if (!allocation) return line;
      const quantity = allocation.quantity;
      const common = { productId: line.productId, variantId: line.variantId, quantity,
        actorUid: params.actorUid, orderId: order.id };
      mutations.push(
        { ...common, kind: "reserve", reason: `Réservation arrivage ${order.orderNumber}` },
        { ...common, kind: "outbound", reason: `Répartition gymnase ${order.orderNumber}` }
      );
      return { ...line, reservedQty: line.reservedQty + quantity,
        toOrderQty: line.toOrderQty - quantity, fulfilledFromStockQty: line.fulfilledFromStockQty + quantity };
    });
    patches.push({ order, lines, status: equipmentStatusAfterFulfillment({ ...order, lines }) });
  }
  writeStockMutations(db, tx, records, mutations);
  for (const { order, lines, status } of patches) {
    const saved = patchOrderInTransaction(db, tx, order, { lines, status });
    if (order.status !== "ready" && saved.status === "ready") newlyReady.push(saved);
  }
  return { dispatch, newlyReady };
}

export async function settleReceiptDispatch(params: {
  db: Firestore;
  newlyReady: EquipmentOrder[];
  actorUid: string;
  appBaseUrl?: string;
}): Promise<void> {
  if (!params.appBaseUrl) return;
  for (const order of params.newlyReady) {
    try {
      await settleEquipmentOrderDocuments({
        db: params.db, order, appBaseUrl: params.appBaseUrl,
        actorUid: params.actorUid, sendEmail: true, notifyReady: true,
      });
    } catch (error) {
      // Stock and dispatch are already committed. Do not retry physical movements
      // because issuing a document failed; the order GET can complete documents.
      console.error("[equipment] receipt documents", error);
    }
  }
}

export async function applyEquipmentReceiptDispatch(params: {
  db: Firestore;
  received: ReceivedLine[];
  actorUid: string;
  appBaseUrl?: string;
}): Promise<EquipmentDispatchSite[]> {
  const result = await params.db.runTransaction((tx) =>
    dispatchReceiptInTransaction({ ...params, tx }));
  await settleReceiptDispatch({ ...params, newlyReady: result.newlyReady });
  return result.dispatch;
}

/** Stock count / intake and any resulting distribution share one transaction.
 * In particular, a concurrent inventory update cannot dispatch someone else's delta.
 */
export async function recordEquipmentStockIntake(params: {
  db: Firestore;
  productId: string;
  variantId: string;
  actorUid: string;
  reason: string;
  appBaseUrl: string;
  change: { kind: "inbound"; quantity: number } | { kind: "set"; available: number };
}): Promise<EquipmentStockRecord> {
  const sku = stockSku(params.productId, params.variantId);
  const result = await params.db.runTransaction(async (tx) => {
    const records = await readStockForTransaction(params.db, tx, [params]);
    const current = records.get(sku)!;
    const delta = params.change.kind === "set" ? params.change.available - current.available : params.change.quantity;
    if (delta === 0) return { stock: current, newlyReady: [] };
    const movement: StockMutation = {
      productId: params.productId, variantId: params.variantId, actorUid: params.actorUid,
      reason: params.reason, kind: params.change.kind === "set" ? "adjust" : "inbound", quantity: delta,
    };
    if (delta < 0) {
      writeStockMutations(params.db, tx, records, [movement]);
      return { stock: records.get(sku)!, newlyReady: [] };
    }
    const dispatched = await dispatchReceiptInTransaction({
      db: params.db, tx, received: [movement], inbound: [movement], actorUid: params.actorUid,
    });
    return { stock: { ...current, available: current.available + delta }, newlyReady: dispatched.newlyReady };
  });
  await settleReceiptDispatch({ ...params, newlyReady: result.newlyReady });
  return result.stock;
}
