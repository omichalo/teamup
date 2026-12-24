/** @jest-environment node */
import type { Firestore } from "firebase-admin/firestore";
import { applyEquipmentStripePaid } from "./apply-stripe-paid";
import { updateEquipmentOrderStatus, setEquipmentOrderPickupSite, setEquipmentOrderCheckoutSession, takeEquipmentOrderFromStock } from "./store-orders";
import { updateEquipmentSupplierStatus } from "./store-supplier";
import { setStockAvailable } from "./store-stock";
import { shouldAutoIssueEquipmentInvoice } from "./invoice-issue";
import { serializeOrder, serializeSupplierOrder } from "./serialize";
import { EQUIPMENT_ORDERS_COLLECTION, EQUIPMENT_STOCK_COLLECTION, EQUIPMENT_STOCK_MOVEMENTS_COLLECTION, EQUIPMENT_SUPPLIER_ORDERS_COLLECTION } from "./collections";

jest.mock("./settle-documents", () => ({ settleEquipmentOrderDocuments: jest.fn() }));

type Data = Record<string, unknown>;
type Ref = { path: string; id: string };
type Query = { collection: string; statuses: string[] };

/** Minimal transactional test store: reads from a snapshot, staged writes commit
 * only when the callback succeeds, and concurrent calls serialize. */
function fakeDb(initial: Record<string, Data>) {
  const docs = new Map(Object.entries(initial));
  let nextId = 0;
  let queue = Promise.resolve();
  function collection(name: string) {
    return {
      doc: (id = `auto-${++nextId}`): Ref => ({ path: `${name}/${id}`, id }),
      where: (_field: string, _operator: string, statuses: string[]): Query => ({ collection: name, statuses }),
    };
  }
  function snap(ref: Ref) {
    return { id: ref.id, exists: docs.has(ref.path), data: () => docs.get(ref.path) };
  }
  function runTransaction<T>(work: (tx: unknown) => Promise<T>): Promise<T> {
    const run = queue.then(async () => {
      const writes: Array<() => void> = [];
      const tx = {
        get: async (target: Ref | Query) => {
          if (writes.length) throw new Error("Firestore reads must precede writes");
          if ("path" in target) return snap(target);
          return { docs: [...docs].filter(([path, value]) => path.startsWith(target.collection + "/") && target.statuses.includes(String(value.status))).map(([path]) => snap({ path, id: path.split("/")[1]! })) };
        },
        set: (ref: Ref, value: Data, options?: { merge?: boolean }) => writes.push(() => docs.set(ref.path, options?.merge ? { ...docs.get(ref.path), ...value } : value)),
        update: (ref: Ref, patch: Data) => writes.push(() => docs.set(ref.path, { ...docs.get(ref.path), ...patch })),
      };
      const result = await work(tx);
      writes.forEach((write) => write());
      return result;
    });
    queue = run.then(() => undefined, () => undefined);
    return run;
  }
  return { db: { collection, runTransaction } as unknown as Firestore, docs };
}

const orderPath = `${EQUIPMENT_ORDERS_COLLECTION}/ord`;
const stockPath = `${EQUIPMENT_STOCK_COLLECTION}/product__default`;
const lotPath = `${EQUIPMENT_SUPPLIER_ORDERS_COLLECTION}/lot`;
const timestamp = "2026-12-24T10:00:00.000Z";
const stock = { productId: "product", variantId: "default", available: 10, reserved: 3, updatedAt: timestamp };
const order = serializeOrder("ord", {
  status: "submitted", paymentStatus: "unpaid", totalCents: 1500, stripeCheckoutSessionId: "cs_test_one",
  createdAt: timestamp, updatedAt: timestamp,
  lines: [{ id: "line", productId: "product", variantId: "default", name: "Article", variantLabel: "Standard",
    quantity: 3, unitPriceCents: 500, reservedQty: 3, toOrderQty: 0, fulfilledFromStockQty: 0 }],
});
const lot = serializeSupplierOrder("lot", {
  status: "ordered", partnerId: "rgsport", lines: [{ productId: "product", variantId: "default", name: "Article", variantLabel: "Standard", quantity: 2 }],
  createdAt: timestamp, updatedAt: timestamp,
});

describe("equipment transaction integrity", () => {
  it("preserves payment and accounting documents across a stale pickup update", async () => {
    const { db, docs } = fakeDb({ [orderPath]: { ...order, paymentStatus: "paid", invoiceNumber: "MAT-1", receiptNumber: "RMT-1" } });
    const updated = await setEquipmentOrderPickupSite({ db, order, pickupSiteId: "gym", pickupSiteLabel: "Gymnase" });
    expect(updated).toMatchObject({ paymentStatus: "paid", invoiceNumber: "MAT-1", receiptNumber: "RMT-1", pickupSiteId: "gym" });
    expect(docs.get(orderPath)).toMatchObject({ invoiceNumber: "MAT-1", receiptNumber: "RMT-1" });
  });

  it("does not pick reserved stock twice from concurrent stale requests", async () => {
    const { db, docs } = fakeDb({ [orderPath]: order, [stockPath]: stock });
    await Promise.all([1, 2].map(() => takeEquipmentOrderFromStock({ db, order, actorUid: "staff" })));
    expect(docs.get(stockPath)).toMatchObject({ available: 7, reserved: 0 });
    expect(docs.get(orderPath)).toMatchObject({ status: "ready", lines: [{ fulfilledFromStockQty: 3 }] });
  });

  it("records a late paid Stripe session on a cancelled order, exactly once", async () => {
    const { db, docs } = fakeDb({ [orderPath]: { ...order, paymentStatus: "cancelled", status: "cancelled" } });
    const results = await Promise.all([1, 2].map(() => applyEquipmentStripePaid({ db, orderId: order.id, sessionId: "cs_test_one", amountTotal: 1500 })));
    expect(results).toEqual([
      { ok: true, duplicate: false, orderId: order.id, amountCents: 1500 },
      { ok: true, duplicate: true, orderId: order.id, amountCents: 1500 },
    ]);
    const current = serializeOrder(order.id, docs.get(orderPath)!);
    expect(current).toMatchObject({ status: "cancelled", paymentStatus: "paid", paymentMethod: "card" });
    expect(shouldAutoIssueEquipmentInvoice(current)).toBe(true);
  });

  it("rejects member cancellation after payment and does not release stock", async () => {
    const { db, docs } = fakeDb({ [orderPath]: { ...order, paymentStatus: "paid" }, [stockPath]: stock });
    await expect(updateEquipmentOrderStatus({ db, order, status: "cancelled", actorUid: "member", memberCancellationOnly: true })).rejects.toThrow();
    expect(docs.get(stockPath)).toEqual(stock);
  });

  it("rejects checkout registration if the order was cancelled or another session won", async () => {
    const cancelled = fakeDb({ [orderPath]: { ...order, status: "cancelled" } });
    await expect(setEquipmentOrderCheckoutSession(cancelled.db, order, "cs_test_two")).rejects.toThrow();
    const competing = fakeDb({ [orderPath]: { ...order, stripeCheckoutSessionId: "cs_test_other" } });
    await expect(setEquipmentOrderCheckoutSession(competing.db, order, "cs_test_two")).rejects.toThrow();
  });

  it("does not duplicate supplier stock or movements on concurrent receipt and replay", async () => {
    const waiting = { ...order, lines: [{ ...order.lines[0]!, reservedQty: 0, toOrderQty: 3 }] };
    const { db, docs } = fakeDb({ [orderPath]: waiting, [lotPath]: lot, [stockPath]: { ...stock, available: 0, reserved: 0 } });
    const receive = () => updateEquipmentSupplierStatus({ db, order: lot, status: "received", actorUid: "staff" });
    const [first, second] = await Promise.all([receive(), receive()]);
    expect(first).toEqual(second);
    expect(await receive()).toEqual(first);
    expect(docs.get(stockPath)).toMatchObject({ available: 0, reserved: 0 });
    expect(docs.get(orderPath)).toMatchObject({ lines: [{ toOrderQty: 1, fulfilledFromStockQty: 2 }] });
    expect([...docs.keys()].filter((path) => path.startsWith(EQUIPMENT_STOCK_MOVEMENTS_COLLECTION + "/"))).toHaveLength(3);
  });

  it("rolls back the lot and stock if supplier dispatch fails before commit", async () => {
    // Reservations above physical stock simulate an inconsistent legacy row:
    // this causes a reserve mutation to fail after the inbound was staged.
    const waiting = { ...order, lines: [{ ...order.lines[0]!, reservedQty: 0, toOrderQty: 3 }] };
    const inconsistent = { ...stock, available: 0, reserved: 3 };
    const { db, docs } = fakeDb({ [orderPath]: waiting, [lotPath]: lot, [stockPath]: inconsistent });
    await expect(updateEquipmentSupplierStatus({ db, order: lot, status: "received", actorUid: "staff" })).rejects.toThrow();
    expect(docs.get(stockPath)).toEqual(inconsistent);
    expect(docs.get(lotPath)).toEqual(lot);
    expect([...docs.keys()].filter((path) => path.startsWith(EQUIPMENT_STOCK_MOVEMENTS_COLLECTION + "/"))).toHaveLength(0);
  });

  it("preserves reservations when correcting inventory and rejects insufficient physical stock", async () => {
    const { db, docs } = fakeDb({ [stockPath]: stock });
    const params = { productId: "product", variantId: "default", actorUid: "staff", reason: "Inventaire" };
    await expect(setStockAvailable(db, { ...params, available: 9 })).resolves.toMatchObject({ available: 9, reserved: 3 });
    await expect(setStockAvailable(db, { ...params, available: 2 })).rejects.toThrow("inférieur aux réservations");
    expect(docs.get(stockPath)).toMatchObject({ available: 9, reserved: 3 });
  });
});
