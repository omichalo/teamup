import type { Firestore } from "firebase-admin/firestore";
import { patchOrderInTransaction } from "./store-orders";
import { EQUIPMENT_ORDERS_COLLECTION } from "./collections";
import { serializeOrder } from "./serialize";

export type EquipmentStripePaidResult =
  | { ok: true; duplicate: boolean; orderId: string; amountCents: number }
  | { ok: false; ignored: string };

export async function applyEquipmentStripePaid(params: {
  db: Firestore;
  orderId: string;
  sessionId: string | undefined;
  amountTotal: number | undefined;
}): Promise<EquipmentStripePaidResult> {
  return params.db.runTransaction(async (tx) => {
    const snap = await tx.get(params.db.collection(EQUIPMENT_ORDERS_COLLECTION).doc(params.orderId));
    if (!snap.exists) return { ok: false, ignored: "unknown equipment order" };
    const order = serializeOrder(snap.id, snap.data() ?? {});
    if (!params.sessionId || params.sessionId !== order.stripeCheckoutSessionId) {
      return { ok: false, ignored: "stale checkout session" };
    }
    if (typeof params.amountTotal !== "number" || params.amountTotal !== order.totalCents) {
      return { ok: false, ignored: "amount mismatch" };
    }
    const duplicate = order.paymentStatus === "paid";
    if (!duplicate) {
      // A late Stripe payment is real even if cancellation has released the stock.
      // Keep cancellation intact, record payment and let document settlement create
      // the invoice, receipt and credit note (refund to be handled by the club).
      patchOrderInTransaction(params.db, tx, order, {
        paymentStatus: "paid", paymentMethod: "card",
        paidAt: order.paidAt ?? new Date().toISOString(),
      });
    }
    return { ok: true, duplicate, orderId: order.id, amountCents: order.totalCents };
  });
}

export function isEquipmentStripeSession(metadata: Record<string, string> | undefined): boolean {
  return metadata?.kind === "equipment" && Boolean(metadata.orderId);
}
