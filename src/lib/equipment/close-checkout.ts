import type { Firestore } from "firebase-admin/firestore";
import { expireCheckoutSession, isCheckoutSessionPaid, retrieveCheckoutSession } from "@/lib/stripe/checkout-session";
import { confirmEquipmentCheckoutPaid } from "./confirm-stripe-checkout";
import type { EquipmentOrder } from "./types";

/** Prevent a payable Checkout session from surviving cancellation or manual
 * payment. Stripe is contacted outside Firestore transactions; the caller must
 * compare the session ID again inside the subsequent order transaction. */
export async function closeEquipmentCheckout(params: {
  db: Firestore;
  order: EquipmentOrder;
  appBaseUrl: string;
  actorUid: string;
}): Promise<EquipmentOrder> {
  const { order } = params;
  if (!order.stripeCheckoutSessionId || order.paymentStatus === "paid") return order;
  const before = await retrieveCheckoutSession(order.stripeCheckoutSessionId);
  if (before.metadata.kind !== "equipment" || before.metadata.orderId !== order.id) {
    throw new Error("Session Stripe incohérente avec cette commande");
  }
  const session = before.status === "open" && !isCheckoutSessionPaid(before)
    ? await expireCheckoutSession(order.stripeCheckoutSessionId) : before;
  if (isCheckoutSessionPaid(session)) {
    const confirmed = await confirmEquipmentCheckoutPaid({ ...params, session });
    if (!confirmed.ok) throw new Error("Le paiement Stripe doit être vérifié avant de continuer");
    return confirmed.order;
  }
  if (session.status !== "expired") {
    throw new Error("Un paiement Stripe est encore en cours. Réessayez après sa confirmation.");
  }
  return order;
}
