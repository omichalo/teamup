import type { Firestore } from "firebase-admin/firestore";
import { getEquipmentOrder, markEquipmentOrderPaid } from "./store-orders";

export type EquipmentStripePaidResult =
  | { ok: true; duplicate: boolean; orderId: string; amountCents: number }
  | { ok: false; ignored: string };

export async function applyEquipmentStripePaid(params: {
  db: Firestore;
  orderId: string;
  sessionId: string | undefined;
  amountTotal: number | undefined;
}): Promise<EquipmentStripePaidResult> {
  const order = await getEquipmentOrder(params.db, params.orderId);
  if (!order) return { ok: false, ignored: "unknown equipment order" };
  if (
    order.stripeCheckoutSessionId &&
    params.sessionId &&
    order.stripeCheckoutSessionId !== params.sessionId
  ) {
    return { ok: false, ignored: "stale checkout session" };
  }
  if (
    typeof params.amountTotal === "number" &&
    params.amountTotal !== order.totalCents
  ) {
    return { ok: false, ignored: "amount mismatch" };
  }
  if (order.paymentStatus === "paid") {
    return {
      ok: true,
      duplicate: true,
      orderId: order.id,
      amountCents: order.totalCents,
    };
  }
  await markEquipmentOrderPaid({
    db: params.db,
    order,
    method: "card",
    stripeCheckoutSessionId: params.sessionId ?? order.stripeCheckoutSessionId,
  });
  return {
    ok: true,
    duplicate: false,
    orderId: order.id,
    amountCents: order.totalCents,
  };
}

export function isEquipmentStripeSession(metadata: Record<string, string> | undefined): boolean {
  return metadata?.kind === "equipment" && Boolean(metadata.orderId);
}
