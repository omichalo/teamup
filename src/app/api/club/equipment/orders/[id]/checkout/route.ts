export const runtime = "nodejs";

import { validateOrigin } from "@/lib/auth/csrf-utils";
import { jsonNoStore } from "@/lib/http/cache-headers";
import { getAppBaseUrl } from "@/lib/club-registration/stripe";
import { canAccessEquipmentOrder } from "@/lib/equipment/access-order";
import { canStartEquipmentCardCheckout } from "@/lib/equipment/card-checkout";
import {
  invalidOriginResponse,
  requireEquipmentShop,
} from "@/lib/equipment/api-auth";
import { reconcileEquipmentOrderStripePayment } from "@/lib/equipment/confirm-stripe-checkout";
import { createEquipmentCheckoutSession } from "@/lib/equipment/stripe-checkout";
import {
  getEquipmentOrder,
  setEquipmentOrderCheckoutSession,
} from "@/lib/equipment/store-orders";
import { expireCheckoutSession, inspectStoredCheckoutSession } from "@/lib/stripe/checkout-session";

type RouteContext = { params: Promise<{ id: string }> };

export async function POST(req: Request, context: RouteContext) {
  if (!validateOrigin(req)) return invalidOriginResponse();
  const auth = await requireEquipmentShop();
  if (!auth.ok) return auth.response;
  const { id } = await context.params;
  const order = await getEquipmentOrder(auth.session.db, id);
  if (
    !order ||
    !canAccessEquipmentOrder({
      role: auth.session.role,
      uid: auth.session.uid,
      order,
    })
  ) {
    return jsonNoStore({ error: "Commande introuvable" }, { status: 404 });
  }
  if (order.status === "cancelled") {
    return jsonNoStore({ error: "Cette commande ne peut plus être payée" }, { status: 409 });
  }
  if (
    !canStartEquipmentCardCheckout({
      role: auth.session.role,
      uid: auth.session.uid,
      order,
    })
  ) {
    return jsonNoStore(
      { error: "Le paiement par carte se fait depuis l’espace de l’adhérent." },
      { status: 403 }
    );
  }
  try {
    const baseUrl = getAppBaseUrl(req);
    const reconciled = await reconcileEquipmentOrderStripePayment({
      db: auth.session.db,
      order,
      appBaseUrl: baseUrl,
      actorUid: auth.session.uid,
    });
    if (reconciled.paymentStatus === "paid") {
      return jsonNoStore({ error: "Cette commande est déjà payée" }, { status: 409 });
    }
    let stored: Awaited<ReturnType<typeof inspectStoredCheckoutSession>> = {
      kind: "none",
    };
    try {
      stored = await inspectStoredCheckoutSession(
        reconciled.stripeCheckoutSessionId
      );
    } catch (inspectError) {
      console.error("[equipment] checkout inspect", inspectError);
      if (reconciled.stripeCheckoutSessionId) {
        return jsonNoStore(
          { error: "Impossible de vérifier le paiement en cours." },
          { status: 503 }
        );
      }
    }
    if (stored.kind === "paid") {
      await reconcileEquipmentOrderStripePayment({
        db: auth.session.db,
        order: reconciled,
        appBaseUrl: baseUrl,
        actorUid: auth.session.uid,
      });
      return jsonNoStore({ error: "Cette commande est déjà payée" }, { status: 409 });
    }
    if (stored.kind === "open") {
      return jsonNoStore({ url: stored.url });
    }
    if (stored.kind === "other" && stored.session.status !== "expired") {
      return jsonNoStore({ error: "Un paiement est encore en cours de confirmation" }, { status: 409 });
    }
    const session = await createEquipmentCheckoutSession({
      order: reconciled,
      customerEmail: reconciled.beneficiaryEmail ?? auth.session.email,
      successUrl: `${baseUrl}/club/materiel/commandes/${reconciled.id}?payment=success`,
      cancelUrl: `${baseUrl}/club/materiel/commandes/${reconciled.id}?payment=cancelled`,
    });
    try {
      await setEquipmentOrderCheckoutSession(auth.session.db, reconciled, session.id);
    } catch (error) {
      // A competing cancellation, payment or checkout won the transaction.
      // Never expose the losing session URL; expire it unless our write committed.
      const current = await getEquipmentOrder(auth.session.db, reconciled.id);
      if (current?.stripeCheckoutSessionId === session.id && current.status !== "cancelled" && current.paymentStatus === "unpaid") {
        return jsonNoStore({ url: session.url });
      }
      await expireCheckoutSession(session.id);
      throw error;
    }
    return jsonNoStore({ url: session.url });
  } catch (error) {
    console.error("[equipment] checkout", error);
    return jsonNoStore({ error: "Paiement en ligne indisponible" }, { status: 500 });
  }
}
