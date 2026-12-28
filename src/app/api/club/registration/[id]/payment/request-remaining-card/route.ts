export const runtime = "nodejs";

import { jsonNoStore } from "@/lib/http/cache-headers";
import { getFirestoreAdmin } from "@/lib/firebase-admin";
import { validateOrigin } from "@/lib/auth/csrf-utils";
import { AUDIT_ACTIONS, logAuditAction } from "@/lib/auth/audit-logger";
import { requireRegistrationManager } from "@/lib/club-registration/payment/api-auth";
import { normalizeRegistrationPayment } from "@/lib/club-registration/payment/normalize-payment";
import {
  assertCanRequestRemainingCardPayment,
  createRemainingBalanceCheckoutSession,
} from "@/lib/club-registration/payment/create-remaining-balance-checkout";
import { persistRemainingCardCheckout } from "@/lib/club-registration/payment/persist-remaining-card-checkout";
import {
  reconcileRegistrationStripePayment,
  requireRecordedPaidCheckout,
} from "@/lib/club-registration/payment/confirm-stripe-checkout-session";
import {
  RegistrationCheckoutLockBusyError,
  withRegistrationCheckoutLock,
} from "@/lib/club-registration/payment/registration-checkout-lock";
import { inspectStoredCheckoutSession } from "@/lib/stripe/checkout-session";
import { expireOpenCheckoutIfAmountChanged } from "@/lib/stripe/open-checkout-reuse";
import { resolveRegistrationPaymentRecipientEmails } from "@/lib/club-registration/resolve-registration-contact-email";
import { formatPersonDisplayName } from "@/lib/shared/person-name-format";
import { getAppBaseUrl } from "@/lib/club-registration/stripe";
import {
  buildRemainingBalancePaymentEmail,
  buildRemainingBalancePaymentEmailSubject,
} from "@/lib/email/remaining-balance-payment-email";
import { getSqyPingLogoAttachment } from "@/lib/email/logo-attachment";
import { sendMail } from "@/lib/mailer";
import type { RegistrationPayment } from "@/lib/club-registration/payment/types";
import type { DocumentReference, Firestore } from "firebase-admin/firestore";

const COLLECTION = "clubRegistrations";

async function sendRemainingCardMail(params: {
  paymentEmails: string[];
  adherentName: string;
  remainingAmountCents: number;
  payment: RegistrationPayment;
  checkoutUrl: string;
  appOrigin: string;
}): Promise<void> {
  const mail = buildRemainingBalancePaymentEmail({
    adherentName: params.adherentName,
    remainingAmountCents: params.remainingAmountCents,
    paidAmountCents: params.payment.paidAmountCents,
    amountToPayCents: params.payment.amountToPayCents,
    checkoutUrl: params.checkoutUrl,
    appOrigin: params.appOrigin,
    originalPaymentMethod: params.payment.paymentMethod,
  });

  await sendMail({
    to: params.paymentEmails,
    subject: buildRemainingBalancePaymentEmailSubject(params.adherentName),
    html: mail.html,
    text: mail.text,
    attachments: [getSqyPingLogoAttachment()],
  });
}

async function requestRemainingCardLocked(params: {
  req: Request;
  db: Firestore;
  docRef: DocumentReference;
  registrationId: string;
  actorUid: string;
  fallbackData: Record<string, unknown>;
}): Promise<{ status: number; body: Record<string, unknown> }> {
  const { db, docRef, registrationId: id, actorUid } = params;

  await reconcileRegistrationStripePayment({
    db,
    registrationId: id,
    actorUid,
  });
  const refreshed = await docRef.get();
  const data = refreshed.data() ?? params.fallbackData;
  const storedSessionId =
    typeof data.stripeCheckoutSessionId === "string"
      ? data.stripeCheckoutSessionId
      : null;
  let stored: Awaited<ReturnType<typeof inspectStoredCheckoutSession>> = {
    kind: "none",
  };
  try {
    stored = await inspectStoredCheckoutSession(storedSessionId);
    if (stored.kind === "paid") {
      const recorded = await requireRecordedPaidCheckout({
        db,
        registrationId: id,
        sessionId: stored.session.id,
        actorUid,
      });
      if (!recorded) {
        return {
          status: 503,
          body: { error: "Impossible de confirmer le paiement en cours." },
        };
      }
    }
  } catch (inspectError) {
    console.error("[remaining-card] inspect", inspectError);
    if (storedSessionId) {
      return {
        status: 503,
        body: { error: "Impossible de vérifier le paiement en cours." },
      };
    }
  }
  const afterInspect = stored.kind === "paid" ? await docRef.get() : refreshed;
  let live = afterInspect.data() ?? data;
  let payment = normalizeRegistrationPayment(live);
  let gate = assertCanRequestRemainingCardPayment({
    payment,
    registrationData: live as Record<string, unknown>,
  });
  if (!gate.ok) {
    return {
      status: stored.kind === "paid" ? 409 : 400,
      body: { error: gate.error },
    };
  }

  let reusedCheckoutUrl: string | null = null;
  let reusedCheckoutSessionId: string | null = null;
  if (stored.kind === "open") {
    try {
      const reuse = await expireOpenCheckoutIfAmountChanged({
        session: stored.session,
        requestedCents: gate.remainingAmountCents,
      });
      if (reuse === "reuse") {
        reusedCheckoutUrl = stored.url;
        reusedCheckoutSessionId = stored.session.id;
      } else if (reuse === "paid") {
        const recorded = await requireRecordedPaidCheckout({
          db,
          registrationId: id,
          sessionId: stored.session.id,
          actorUid,
        });
        if (!recorded) {
          return {
            status: 503,
            body: { error: "Impossible de confirmer le paiement en cours." },
          };
        }
        const afterPaidRace = await docRef.get();
        live = afterPaidRace.data() ?? live;
        payment = normalizeRegistrationPayment(live);
        gate = assertCanRequestRemainingCardPayment({
          payment,
          registrationData: live as Record<string, unknown>,
        });
        if (!gate.ok) {
          return { status: 409, body: { error: gate.error } };
        }
      }
    } catch (reuseError) {
      console.error("[remaining-card] reuse", reuseError);
      return {
        status: 503,
        body: { error: "Impossible de vérifier le paiement en cours." },
      };
    }
  }

  const paymentEmails = resolveRegistrationPaymentRecipientEmails(live);
  const paymentEmail = paymentEmails[0] ?? null;
  if (!paymentEmail) {
    return {
      status: 400,
      body: {
        error:
          "Aucune adresse e-mail exploitable pour envoyer le lien de paiement du solde.",
      },
    };
  }

  const adherentName =
    formatPersonDisplayName(
      typeof live.firstName === "string" ? live.firstName : undefined,
      typeof live.lastName === "string" ? live.lastName : undefined
    ) || "adhérent";
  const baseUrl = getAppBaseUrl(params.req);

  let checkoutUrl = reusedCheckoutUrl;
  let checkoutSessionId = reusedCheckoutSessionId;

  if (!checkoutUrl || !checkoutSessionId) {
    const successUrl = `${baseUrl}/club/mes-inscriptions?payment=success&registration=${encodeURIComponent(id)}`;
    const cancelUrl = `${baseUrl}/club/mes-inscriptions?payment=cancelled&registration=${encodeURIComponent(id)}`;
    const session = await createRemainingBalanceCheckoutSession({
      registrationId: id,
      remainingAmountCents: gate.remainingAmountCents,
      customerEmail: paymentEmail,
      adherentName,
      successUrl,
      cancelUrl,
    });

    if (!session.url) {
      return {
        status: 502,
        body: { error: "Stripe n’a pas renvoyé d’URL de paiement." },
      };
    }

    checkoutUrl = session.url;
    checkoutSessionId = session.id;
  }

  const persisted = await persistRemainingCardCheckout({
    db,
    docRef,
    actorUid,
    checkoutSessionId,
    checkoutUrl,
    paymentEmails,
    expectedRemainingCents: gate.remainingAmountCents,
  });
  if (!persisted.ok) {
    return { status: persisted.status, body: { error: persisted.error } };
  }

  await sendRemainingCardMail({
    paymentEmails,
    adherentName,
    remainingAmountCents: persisted.remainingAmountCents,
    payment: persisted.payment,
    checkoutUrl,
    appOrigin: baseUrl,
  });

  logAuditAction(AUDIT_ACTIONS.CLUB_REGISTRATION_PAYMENT_REQUESTED, actorUid, {
    resource: "clubRegistration",
    resourceId: id,
    details: {
      action: "request_remaining_card",
      remainingAmountCents: persisted.remainingAmountCents,
      originalPaymentMethod: persisted.payment.paymentMethod,
      checkoutSessionId,
      reusedOpenCheckout: Boolean(reusedCheckoutUrl),
    },
    success: true,
  });

  return {
    status: 200,
    body: {
      success: true,
      payment: persisted.payment,
      remainingAmountCents: persisted.remainingAmountCents,
      checkoutUrl,
      checkoutSessionId,
    },
  };
}

/**
 * POST /api/club/registration/[id]/payment/request-remaining-card
 * Crée un Checkout Stripe sur le reste dû et envoie le lien à l’adhérent.
 */
export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    if (!validateOrigin(req)) {
      return jsonNoStore({ error: "Invalid origin" }, { status: 403 });
    }

    const auth = await requireRegistrationManager();
    if (!auth.ok) {
      return jsonNoStore({ error: auth.error }, { status: auth.status });
    }

    const { id } = await context.params;
    const db = getFirestoreAdmin();
    const docRef = db.collection(COLLECTION).doc(id);
    const snap = await docRef.get();
    if (!snap.exists) {
      return jsonNoStore({ error: "Dossier introuvable" }, { status: 404 });
    }

    const result = await withRegistrationCheckoutLock(db, id, () =>
      requestRemainingCardLocked({
        req,
        db,
        docRef,
        registrationId: id,
        actorUid: auth.uid,
        fallbackData: (snap.data() ?? {}) as Record<string, unknown>,
      })
    );

    return jsonNoStore(result.body, { status: result.status });
  } catch (error) {
    if (error instanceof RegistrationCheckoutLockBusyError) {
      return jsonNoStore({ error: error.message }, { status: 503 });
    }
    console.error("[api/club/registration/payment/request-remaining-card POST]", error);
    return jsonNoStore(
      { error: "Impossible d’envoyer le lien CB pour le reste dû" },
      { status: 500 }
    );
  }
}
