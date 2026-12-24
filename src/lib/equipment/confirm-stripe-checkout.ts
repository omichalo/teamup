import type { Firestore } from "firebase-admin/firestore";
import { AUDIT_ACTIONS, logAuditAction } from "@/lib/auth/audit-logger";
import {
  isCheckoutSessionPaid,
  retrieveCheckoutSession,
  type RetrievedCheckoutSession,
} from "@/lib/stripe/checkout-session";
import { applyEquipmentStripePaid, isEquipmentStripeSession } from "./apply-stripe-paid";
import { settleEquipmentOrderDocuments } from "./settle-documents";
import { getEquipmentOrder } from "./store-orders";
import type { EquipmentOrder } from "./types";

export async function confirmEquipmentCheckoutPaid(params: {
  db: Firestore;
  session: {
    id?: string;
    payment_status?: string | null;
    amount_total?: number | null;
    metadata?: Record<string, string>;
  };
  appBaseUrl: string;
  actorUid: string;
  eventId?: string;
}): Promise<
  | { ok: true; duplicate: boolean; order: EquipmentOrder }
  | { ok: false; ignored: string }
> {
  if (
    params.session.payment_status &&
    !isCheckoutSessionPaid(params.session)
  ) {
    return { ok: false, ignored: "checkout completed but payment not settled" };
  }
  if (!isEquipmentStripeSession(params.session.metadata)) {
    return { ok: false, ignored: "not an equipment checkout" };
  }
  const orderId = params.session.metadata?.orderId ?? "";
  const applied = await applyEquipmentStripePaid({
    db: params.db,
    orderId,
    sessionId: params.session.id,
    amountTotal:
      typeof params.session.amount_total === "number"
        ? params.session.amount_total
        : undefined,
  });
  if (!applied.ok) {
    return applied;
  }
  if (!applied.duplicate) {
    logAuditAction(AUDIT_ACTIONS.EQUIPMENT_PAYMENT_RECORDED, params.actorUid, {
      resource: "equipmentOrder",
      resourceId: applied.orderId,
      details: {
        eventId: params.eventId ?? null,
        checkoutSessionId: params.session.id,
        amountCents: applied.amountCents,
        method: "card",
      },
      success: true,
    });
  }
  const paidOrder = await getEquipmentOrder(params.db, applied.orderId);
  if (!paidOrder) {
    return { ok: false, ignored: "unknown equipment order" };
  }
  const settled = await settleEquipmentOrderDocuments({
    db: params.db,
    order: paidOrder,
    appBaseUrl: params.appBaseUrl,
    actorUid: params.actorUid,
    sendEmail: !applied.duplicate,
  });
  return { ok: true, duplicate: applied.duplicate, order: settled };
}

export async function reconcileEquipmentOrderStripePayment(params: {
  db: Firestore;
  order: EquipmentOrder;
  appBaseUrl: string;
  actorUid: string;
}): Promise<EquipmentOrder> {
  if (
    params.order.paymentStatus === "paid" ||
    params.order.status === "cancelled" ||
    !params.order.stripeCheckoutSessionId
  ) {
    return params.order;
  }
  try {
    const session = await retrieveCheckoutSession(
      params.order.stripeCheckoutSessionId
    );
    if (!sessionBelongsToOrder(session, params.order.id)) {
      return params.order;
    }
    if (!isCheckoutSessionPaid(session)) {
      return params.order;
    }
    const confirmed = await confirmEquipmentCheckoutPaid({
      db: params.db,
      session,
      appBaseUrl: params.appBaseUrl,
      actorUid: params.actorUid,
    });
    return confirmed.ok ? confirmed.order : params.order;
  } catch (error) {
    console.error("[equipment] stripe reconcile", error);
    return params.order;
  }
}

export async function reconcileEquipmentOrdersStripePayments(params: {
  db: Firestore;
  orders: EquipmentOrder[];
  appBaseUrl: string;
  actorUid: string;
}): Promise<EquipmentOrder[]> {
  const next: EquipmentOrder[] = [];
  for (const order of params.orders) {
    next.push(
      await reconcileEquipmentOrderStripePayment({
        db: params.db,
        order,
        appBaseUrl: params.appBaseUrl,
        actorUid: params.actorUid,
      })
    );
  }
  return next;
}

function sessionBelongsToOrder(
  session: RetrievedCheckoutSession,
  orderId: string
): boolean {
  return (
    session.metadata.orderId === orderId || session.client_reference_id === orderId
  );
}
