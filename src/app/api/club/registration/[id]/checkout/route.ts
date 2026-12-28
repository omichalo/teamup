export const runtime = "nodejs";

import { cookies } from "next/headers";
import type { DocumentData } from "firebase-admin/firestore";
import { jsonNoStore } from "@/lib/http/cache-headers";
import { adminAuth, getFirestoreAdmin } from "@/lib/firebase-admin";
import { resolveRole } from "@/lib/auth/roles";
import { validateOrigin } from "@/lib/auth/csrf-utils";
import { checkRateLimit } from "@/lib/auth/rate-limit";
import { AUDIT_ACTIONS, logAuditAction } from "@/lib/auth/audit-logger";
import { effectiveLinkedAccountUids } from "@/lib/club-registration/effective-linked-accounts";
import { canAccessClubRegistration } from "@/lib/club-registration/registration-access";
import { getAppBaseUrl } from "@/lib/club-registration/stripe";
import { normalizeRegistrationPayment } from "@/lib/club-registration/payment/normalize-payment";
import {
  calculateQuoteForRecord,
  resolveRegistrationConfigForRecord,
} from "@/lib/club-registration-config/pricing-resolve";
import { resolveRegistrationDonationPricing } from "@/lib/club-registration/resolve-registration-donation";
import { resolveRegistrationPaymentRecipientEmails } from "@/lib/club-registration/resolve-registration-contact-email";
import {
  createStripeCheckoutForRegistration,
  persistSelfServiceStripeCheckout,
  recalculatePaymentForRequest,
} from "@/lib/club-registration/request-payment-checkout";
import {
  canSelfServiceCheckout,
  resolveSelfServicePayableCents,
} from "@/lib/club-registration/self-service-checkout";
import { reconcileRegistrationStripePayment } from "@/lib/club-registration/payment/confirm-stripe-checkout-session";
import {
  inspectStoredCheckoutSession,
  storedPaidSessionBlocksNewCheckout,
} from "@/lib/stripe/checkout-session";
import { expireOpenCheckoutIfAmountChanged } from "@/lib/stripe/open-checkout-reuse";
import {
  parseStripeChargeMode,
  resolveCheckoutChargeAmounts,
  resolveStripeChargeForMode,
} from "@/lib/club-registration/payment/resolve-remaining-payable";
import { formatPersonDisplayName } from "@/lib/shared/person-name-format";
import type { PriceQuote } from "@/lib/pricing/types";

const COLLECTION = "clubRegistrations";

async function resolveQuoteFromRegistration(
  data: DocumentData
): Promise<PriceQuote | null> {
  return calculateQuoteForRecord(data as Record<string, unknown>);
}

/**
 * POST /api/club/registration/[id]/checkout
 * Génère un lien Stripe Checkout pour le soumettant du dossier (sans e-mail).
 */
export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    if (!validateOrigin(req)) {
      return jsonNoStore({ error: "Invalid origin" }, { status: 403 });
    }

    const cookieStore = await cookies();
    const sessionCookie = cookieStore.get("__session")?.value;
    if (!sessionCookie) {
      return jsonNoStore({ error: "Authentification requise" }, { status: 401 });
    }

    const decoded = await adminAuth.verifySessionCookie(sessionCookie, true);
    if (!decoded.email_verified) {
      return jsonNoStore({ error: "Email non vérifié" }, { status: 403 });
    }
    const role = resolveRole(decoded.role as string | undefined);
    const { id } = await context.params;

    const rate = checkRateLimit(`club-checkout:${decoded.uid}:${id}`, 5, 15 * 60 * 1000);
    if (!rate.allowed) {
      return jsonNoStore(
        { error: "Trop de demandes de paiement. Réessayez dans quelques minutes." },
        { status: 429 }
      );
    }

    const db = getFirestoreAdmin();
    const docRef = db.collection(COLLECTION).doc(id);
    const snap = await docRef.get();
    if (!snap.exists) {
      return jsonNoStore({ error: "Dossier introuvable" }, { status: 404 });
    }

    const data = snap.data() ?? {};
    const linkedAccountUids = effectiveLinkedAccountUids(data);
    if (!canAccessClubRegistration(role, linkedAccountUids, decoded.uid)) {
      return jsonNoStore({ error: "Accès refusé" }, { status: 403 });
    }

    await reconcileRegistrationStripePayment({
      db,
      registrationId: id,
      actorUid: decoded.uid,
    });
    const refreshed = await docRef.get();
    let live = refreshed.data() ?? data;
    const storedSessionId =
      typeof live.stripeCheckoutSessionId === "string"
        ? live.stripeCheckoutSessionId
        : null;
    let stored: Awaited<ReturnType<typeof inspectStoredCheckoutSession>> = {
      kind: "none",
    };
    try {
      stored = await inspectStoredCheckoutSession(storedSessionId);
    } catch (inspectError) {
      console.error("[api/club/registration/checkout] inspect", inspectError);
      if (storedSessionId) {
        return jsonNoStore(
          { error: "Impossible de vérifier le paiement en cours." },
          { status: 503 }
        );
      }
    }
    if (stored.kind === "paid") {
      await reconcileRegistrationStripePayment({
        db,
        registrationId: id,
        actorUid: decoded.uid,
      });
      const afterPaid = await docRef.get();
      live = afterPaid.data() ?? live;
      if (storedPaidSessionBlocksNewCheckout(canSelfServiceCheckout(live))) {
        return jsonNoStore(
          { error: "Ce dossier est déjà payé." },
          { status: 409 }
        );
      }
    }
    if (!canSelfServiceCheckout(live)) {
      return jsonNoStore(
        { error: "Ce dossier n'est pas éligible au paiement en ligne." },
        { status: 400 }
      );
    }

    const paymentEmails = resolveRegistrationPaymentRecipientEmails(live);
    const paymentEmail = paymentEmails[0] ?? null;
    if (!paymentEmail) {
      return jsonNoStore(
        { error: "Aucune adresse e-mail exploitable pour le paiement." },
        { status: 400 }
      );
    }

    const adherentName =
      formatPersonDisplayName(
        typeof live.firstName === "string" ? live.firstName : undefined,
        typeof live.lastName === "string" ? live.lastName : undefined
      ) || "adhérent";
    const baseUrl = getAppBaseUrl(req);
    const successUrl = `${baseUrl}/club/mes-inscriptions?payment=success&registration=${encodeURIComponent(id)}`;
    const cancelUrl = `${baseUrl}/club/mes-inscriptions?payment=cancelled&registration=${encodeURIComponent(id)}`;

    const quote = await resolveQuoteFromRegistration(live);
    const pricingConfig = await resolveRegistrationConfigForRecord(
      live as Record<string, unknown>
    );
    const donationPricing =
      quote != null
        ? resolveRegistrationDonationPricing(quote, live as Record<string, unknown>)
        : null;
    const invoiceTotalCents = donationPricing?.invoiceTotalCents ?? quote?.totalCents ?? 0;

    let payment = recalculatePaymentForRequest(
      normalizeRegistrationPayment(live),
      quote,
      invoiceTotalCents
    );

    const body = ((await req.json().catch(() => ({}))) ?? {}) as { charge?: unknown };
    const chargeMode = parseStripeChargeMode(body.charge);
    let charge = resolveCheckoutChargeAmounts(
      payment,
      resolveSelfServicePayableCents(live)
    );
    let stripeCharge = resolveStripeChargeForMode(charge, chargeMode);

    if (stripeCharge.stripeCents <= 0) {
      return jsonNoStore({ error: "Aucun montant à régler en ligne pour ce dossier." }, { status: 400 });
    }

    if (stored.kind === "open" && canSelfServiceCheckout(live)) {
      try {
        const reuse = await expireOpenCheckoutIfAmountChanged({
          session: stored.session,
          requestedCents: stripeCharge.stripeCents,
        });
        if (reuse === "reuse") {
          return jsonNoStore(
            { success: true, checkoutUrl: stored.url },
            { status: 200 }
          );
        }
        if (reuse === "paid") {
          await reconcileRegistrationStripePayment({
            db,
            registrationId: id,
            actorUid: decoded.uid,
          });
          const afterPaidRace = await docRef.get();
          live = afterPaidRace.data() ?? live;
          if (storedPaidSessionBlocksNewCheckout(canSelfServiceCheckout(live))) {
            return jsonNoStore(
              { error: "Ce dossier est déjà payé." },
              { status: 409 }
            );
          }
          if (!canSelfServiceCheckout(live)) {
            return jsonNoStore(
              { error: "Ce dossier n'est pas éligible au paiement en ligne." },
              { status: 400 }
            );
          }
          payment = recalculatePaymentForRequest(
            normalizeRegistrationPayment(live),
            quote,
            invoiceTotalCents
          );
          charge = resolveCheckoutChargeAmounts(
            payment,
            resolveSelfServicePayableCents(live)
          );
          stripeCharge = resolveStripeChargeForMode(charge, chargeMode);
          if (stripeCharge.stripeCents <= 0) {
            return jsonNoStore(
              { error: "Aucun montant à régler en ligne pour ce dossier." },
              { status: 400 }
            );
          }
        }
      } catch (reuseError) {
        console.error("[api/club/registration/checkout] reuse", reuseError);
        return jsonNoStore(
          { error: "Impossible de vérifier le paiement en cours." },
          { status: 503 }
        );
      }
    }

    const checkoutResult = await createStripeCheckoutForRegistration({
      registrationId: id,
      quote,
      donationPricing,
      pricingConfig,
      payment,
      amountToPayCents: charge.amountToPayCents,
      alreadyPaidCents: charge.alreadyPaidCents,
      remainingPayableCents: stripeCharge.stripeCents,
      reservedHolidayVoucherCents: stripeCharge.reservedHolidayVoucherCents,
      paymentEmail,
      adherentName,
      successUrl,
      cancelUrl,
    });

    if (!checkoutResult.ok) {
      return jsonNoStore(checkoutResult.body, { status: checkoutResult.status });
    }

    await persistSelfServiceStripeCheckout({
      docRef,
      checkout: checkoutResult.result,
    });

    const sessionUrl = checkoutResult.result.session.url;
    if (!sessionUrl) {
      return jsonNoStore(
        { error: "Stripe n'a pas retourné de lien de paiement." },
        { status: 502 }
      );
    }

    logAuditAction(AUDIT_ACTIONS.CLUB_REGISTRATION_PAYMENT_REQUESTED, decoded.uid, {
      resource: "clubRegistration",
      resourceId: id,
      details: {
        amountCents: stripeCharge.stripeCents,
        stripeCheckoutSessionId: checkoutResult.result.session.id,
        selfService: true,
      },
      success: true,
    });

    return jsonNoStore({ success: true, checkoutUrl: sessionUrl }, { status: 200 });
  } catch (error) {
    console.error("[api/club/registration/checkout]", error);
    return jsonNoStore(
      { error: "Impossible d'ouvrir la page de paiement" },
      { status: 500 }
    );
  }
}
