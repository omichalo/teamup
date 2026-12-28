export const runtime = "nodejs";

import { jsonNoStore } from "@/lib/http/cache-headers";
import { getFirestoreAdmin } from "@/lib/firebase-admin";
import { getAppBaseUrl } from "@/lib/club-registration/stripe";
import { verifyStripeWebhookSignature } from "@/lib/club-registration/stripe-webhook-signature";
import { confirmRegistrationCheckoutPaid } from "@/lib/club-registration/payment/confirm-stripe-checkout-session";
import { confirmEquipmentCheckoutPaid } from "@/lib/equipment/confirm-stripe-checkout";
import { isEquipmentStripeSession } from "@/lib/equipment/apply-stripe-paid";
import { STRIPE_PAID_CHECKOUT_STATUSES } from "@/lib/stripe/checkout-session";

type StripeWebhookEvent = {
  id: string;
  type: string;
  data?: {
    object?: {
      id?: string;
      payment_status?: string;
      amount_total?: number;
      client_reference_id?: string;
      invoice?: string;
      metadata?: Record<string, string>;
    };
  };
};

export async function POST(req: Request) {
  try {
    const payload = await req.text();
    if (
      !verifyStripeWebhookSignature(
        payload,
        req.headers.get("stripe-signature"),
      )
    ) {
      return jsonNoStore(
        { error: "Signature Stripe invalide" },
        { status: 400 },
      );
    }

    const event = JSON.parse(payload) as StripeWebhookEvent;
    const equipmentAsyncPaid =
      event.type === "checkout.session.async_payment_succeeded" &&
      isEquipmentStripeSession(event.data?.object?.metadata);
    if (event.type !== "checkout.session.completed" && !equipmentAsyncPaid) {
      return jsonNoStore({ received: true }, { status: 200 });
    }

    const session = event.data?.object;
    const stripePaymentStatus = session?.payment_status;
    if (
      stripePaymentStatus &&
      !STRIPE_PAID_CHECKOUT_STATUSES.has(stripePaymentStatus)
    ) {
      return jsonNoStore(
        {
          received: true,
          ignored: "checkout completed but payment not settled",
        },
        { status: 200 },
      );
    }
    const db = getFirestoreAdmin();
    if (isEquipmentStripeSession(session?.metadata)) {
      const confirmed = await confirmEquipmentCheckoutPaid({
        db,
        session: {
          ...(session?.id ? { id: session.id } : {}),
          payment_status: session?.payment_status ?? null,
          amount_total: session?.amount_total ?? null,
          ...(session?.metadata ? { metadata: session.metadata } : {}),
        },
        appBaseUrl: getAppBaseUrl(req),
        actorUid: "stripe",
        eventId: event.id,
      });
      if (!confirmed.ok) {
        return jsonNoStore(
          { received: true, ignored: confirmed.ignored },
          { status: 200 },
        );
      }
      return jsonNoStore(
        { received: true, duplicate: confirmed.duplicate },
        { status: 200 },
      );
    }

    const registrationId =
      session?.metadata?.registrationId || session?.client_reference_id || null;
    if (!registrationId) {
      return jsonNoStore(
        { received: true, ignored: "missing registration id" },
        { status: 200 },
      );
    }

    const confirmed = await confirmRegistrationCheckoutPaid({
      db,
      registrationId,
      session: {
        ...(session?.id ? { id: session.id } : {}),
        payment_status: session?.payment_status ?? "paid",
        amount_total: session?.amount_total ?? null,
        invoice: typeof session?.invoice === "string" ? session.invoice : null,
        ...(session?.metadata ? { metadata: session.metadata } : {}),
      },
      actorUid: "stripe",
      eventId: event.id,
    });
    if (!confirmed.ok) {
      if (confirmed.ignored === "missing payment ledger") {
        return jsonNoStore(
          { error: "Dossier paiement incomplet" },
          { status: 500 },
        );
      }
      return jsonNoStore(
        { received: true, ignored: confirmed.ignored },
        { status: 200 },
      );
    }
    if (confirmed.duplicate) {
      return jsonNoStore({ received: true, duplicate: true }, { status: 200 });
    }
    return jsonNoStore({ received: true }, { status: 200 });
  } catch (error) {
    console.error("[api/stripe/webhook]", error);
    return jsonNoStore(
      { error: "Webhook Stripe impossible à traiter" },
      { status: 500 },
    );
  }
}
