import type { DocumentData, DocumentReference, Firestore } from "firebase-admin/firestore";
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
import {
  reconcileRegistrationStripePayment,
  requireRecordedPaidCheckout,
} from "@/lib/club-registration/payment/confirm-stripe-checkout-session";
import {
  expireCheckoutSession,
  inspectStoredCheckoutSession,
  storedPaidSessionBlocksNewCheckout,
} from "@/lib/stripe/checkout-session";
import {
  expireOpenCheckoutIfAmountChanged,
  openCheckoutMatchesRequestedAmount,
} from "@/lib/stripe/open-checkout-reuse";
import {
  parseStripeChargeMode,
  resolveCheckoutChargeAmounts,
  resolveStripeChargeForMode,
} from "@/lib/club-registration/payment/resolve-remaining-payable";
import { formatPersonDisplayName } from "@/lib/shared/person-name-format";
import { AUDIT_ACTIONS, logAuditAction } from "@/lib/auth/audit-logger";
import type { PriceQuote } from "@/lib/pricing/types";

export type CheckoutJsonResult = {
  status: number;
  body: Record<string, unknown>;
};

async function resolveQuoteFromRegistration(
  data: DocumentData
): Promise<PriceQuote | null> {
  return calculateQuoteForRecord(data as Record<string, unknown>);
}

async function confirmPaidOrRetry(params: {
  db: Firestore;
  registrationId: string;
  sessionId: string;
  actorUid: string;
}): Promise<CheckoutJsonResult | null> {
  const recorded = await requireRecordedPaidCheckout(params);
  if (!recorded) {
    return {
      status: 503,
      body: { error: "Impossible de confirmer le paiement en cours." },
    };
  }
  return null;
}

/** Ouvre ou réutilise le Checkout libre-service. À appeler sous verrou dossier. */
export async function openSelfServiceCheckout(params: {
  req: Request;
  db: Firestore;
  docRef: DocumentReference;
  registrationId: string;
  actorUid: string;
  fallbackData: DocumentData;
  baseUrl: string;
}): Promise<CheckoutJsonResult> {
  const { db, docRef, registrationId: id, actorUid } = params;

  await reconcileRegistrationStripePayment({
    db,
    registrationId: id,
    actorUid,
  });
  const refreshed = await docRef.get();
  let live = refreshed.data() ?? params.fallbackData;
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
      return {
        status: 503,
        body: { error: "Impossible de vérifier le paiement en cours." },
      };
    }
  }
  if (stored.kind === "paid") {
    const blocked = await confirmPaidOrRetry({
      db,
      registrationId: id,
      sessionId: stored.session.id,
      actorUid,
    });
    if (blocked) return blocked;
    const afterPaid = await docRef.get();
    live = afterPaid.data() ?? live;
    if (storedPaidSessionBlocksNewCheckout(canSelfServiceCheckout(live))) {
      return { status: 409, body: { error: "Ce dossier est déjà payé." } };
    }
  }
  if (!canSelfServiceCheckout(live)) {
    return {
      status: 400,
      body: { error: "Ce dossier n'est pas éligible au paiement en ligne." },
    };
  }

  const paymentEmails = resolveRegistrationPaymentRecipientEmails(live);
  const paymentEmail = paymentEmails[0] ?? null;
  if (!paymentEmail) {
    return {
      status: 400,
      body: { error: "Aucune adresse e-mail exploitable pour le paiement." },
    };
  }

  const adherentName =
    formatPersonDisplayName(
      typeof live.firstName === "string" ? live.firstName : undefined,
      typeof live.lastName === "string" ? live.lastName : undefined
    ) || "adhérent";
  const successUrl = `${params.baseUrl}/club/mes-inscriptions?payment=success&registration=${encodeURIComponent(id)}`;
  const cancelUrl = `${params.baseUrl}/club/mes-inscriptions?payment=cancelled&registration=${encodeURIComponent(id)}`;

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

  const body = ((await params.req.json().catch(() => ({}))) ?? {}) as {
    charge?: unknown;
  };
  const chargeMode = parseStripeChargeMode(body.charge);
  let charge = resolveCheckoutChargeAmounts(
    payment,
    resolveSelfServicePayableCents(live)
  );
  let stripeCharge = resolveStripeChargeForMode(charge, chargeMode);

  if (stripeCharge.stripeCents <= 0) {
    return {
      status: 400,
      body: { error: "Aucun montant à régler en ligne pour ce dossier." },
    };
  }

  if (stored.kind === "open" && canSelfServiceCheckout(live)) {
    try {
      const reuse = await expireOpenCheckoutIfAmountChanged({
        session: stored.session,
        requestedCents: stripeCharge.stripeCents,
      });
      if (reuse === "reuse") {
        return {
          status: 200,
          body: { success: true, checkoutUrl: stored.url },
        };
      }
      if (reuse === "paid") {
        const blocked = await confirmPaidOrRetry({
          db,
          registrationId: id,
          sessionId: stored.session.id,
          actorUid,
        });
        if (blocked) return blocked;
        const afterPaidRace = await docRef.get();
        live = afterPaidRace.data() ?? live;
        if (storedPaidSessionBlocksNewCheckout(canSelfServiceCheckout(live))) {
          return { status: 409, body: { error: "Ce dossier est déjà payé." } };
        }
        if (!canSelfServiceCheckout(live)) {
          return {
            status: 400,
            body: { error: "Ce dossier n'est pas éligible au paiement en ligne." },
          };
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
          return {
            status: 400,
            body: { error: "Aucun montant à régler en ligne pour ce dossier." },
          };
        }
      }
    } catch (reuseError) {
      console.error("[api/club/registration/checkout] reuse", reuseError);
      return {
        status: 503,
        body: { error: "Impossible de vérifier le paiement en cours." },
      };
    }
  }

  const previousSessionId =
    typeof live.stripeCheckoutSessionId === "string"
      ? live.stripeCheckoutSessionId
      : null;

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
    return { status: checkoutResult.status, body: checkoutResult.body };
  }

  const persisted = await persistSelfServiceStripeCheckout({
    db,
    docRef,
    checkout: checkoutResult.result,
    previousSessionId,
  });
  if (persisted === "superseded") {
    const latest = await docRef.get();
    const latestId =
      typeof latest.data()?.stripeCheckoutSessionId === "string"
        ? (latest.data()?.stripeCheckoutSessionId as string)
        : null;
    if (
      checkoutResult.result.session.id &&
      checkoutResult.result.session.id !== latestId
    ) {
      await expireCheckoutSession(checkoutResult.result.session.id);
    }
    const latestStored = await inspectStoredCheckoutSession(latestId);
    if (
      latestStored.kind === "open" &&
      openCheckoutMatchesRequestedAmount(
        latestStored.session,
        stripeCharge.stripeCents
      )
    ) {
      return {
        status: 200,
        body: { success: true, checkoutUrl: latestStored.url },
      };
    }
    return {
      status: 503,
      body: { error: "Impossible de vérifier le paiement en cours." },
    };
  }

  const sessionUrl = checkoutResult.result.session.url;
  if (!sessionUrl) {
    return {
      status: 502,
      body: { error: "Stripe n'a pas retourné de lien de paiement." },
    };
  }

  logAuditAction(AUDIT_ACTIONS.CLUB_REGISTRATION_PAYMENT_REQUESTED, actorUid, {
    resource: "clubRegistration",
    resourceId: id,
    details: {
      amountCents: stripeCharge.stripeCents,
      stripeCheckoutSessionId: checkoutResult.result.session.id,
      selfService: true,
    },
    success: true,
  });

  return { status: 200, body: { success: true, checkoutUrl: sessionUrl } };
}
