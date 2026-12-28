export const runtime = "nodejs";

import { FieldValue } from "firebase-admin/firestore";
import { jsonNoStore } from "@/lib/http/cache-headers";
import { getFirestoreAdmin } from "@/lib/firebase-admin";
import { validateOrigin } from "@/lib/auth/csrf-utils";
import { AUDIT_ACTIONS, logAuditAction } from "@/lib/auth/audit-logger";
import { requireRegistrationManager } from "@/lib/club-registration/payment/api-auth";
import {
  normalizeRegistrationPayment,
  paymentToFirestoreUpdate,
} from "@/lib/club-registration/payment/normalize-payment";
import {
  assertCanRequestRemainingCardPayment,
  createRemainingBalanceCheckoutSession,
  preparePaymentForRemainingCardCheckout,
} from "@/lib/club-registration/payment/create-remaining-balance-checkout";
import { getAppBaseUrl } from "@/lib/club-registration/stripe";
import { reconcileRegistrationStripePayment } from "@/lib/club-registration/payment/confirm-stripe-checkout-session";
import { inspectStoredCheckoutSession } from "@/lib/stripe/checkout-session";
import { expireOpenCheckoutIfAmountChanged } from "@/lib/stripe/open-checkout-reuse";
import {
  formatRegistrationPaymentEmailsForStorage,
  resolveRegistrationPaymentRecipientEmails,
} from "@/lib/club-registration/resolve-registration-contact-email";
import { formatPersonDisplayName } from "@/lib/shared/person-name-format";
import {
  buildRemainingBalancePaymentEmail,
  buildRemainingBalancePaymentEmailSubject,
} from "@/lib/email/remaining-balance-payment-email";
import { getSqyPingLogoAttachment } from "@/lib/email/logo-attachment";
import { sendMail } from "@/lib/mailer";
import type { RegistrationPayment } from "@/lib/club-registration/payment/types";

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

    await reconcileRegistrationStripePayment({
      db,
      registrationId: id,
      actorUid: auth.uid,
    });
    const refreshed = await docRef.get();
    const data = refreshed.data() ?? snap.data() ?? {};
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
        await reconcileRegistrationStripePayment({
          db,
          registrationId: id,
          actorUid: auth.uid,
        });
      }
    } catch (inspectError) {
      console.error("[remaining-card] inspect", inspectError);
      if (storedSessionId) {
        return jsonNoStore(
          { error: "Impossible de vérifier le paiement en cours." },
          { status: 503 }
        );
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
      return jsonNoStore(
        { error: gate.error },
        { status: stored.kind === "paid" ? 409 : 400 }
      );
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
          await reconcileRegistrationStripePayment({
            db,
            registrationId: id,
            actorUid: auth.uid,
          });
          const afterPaidRace = await docRef.get();
          live = afterPaidRace.data() ?? live;
          payment = normalizeRegistrationPayment(live);
          gate = assertCanRequestRemainingCardPayment({
            payment,
            registrationData: live as Record<string, unknown>,
          });
          if (!gate.ok) {
            return jsonNoStore({ error: gate.error }, { status: 409 });
          }
        }
      } catch (reuseError) {
        console.error("[remaining-card] reuse", reuseError);
        return jsonNoStore(
          { error: "Impossible de vérifier le paiement en cours." },
          { status: 503 }
        );
      }
    }

    const paymentEmails = resolveRegistrationPaymentRecipientEmails(live);
    const paymentEmail = paymentEmails[0] ?? null;
    if (!paymentEmail) {
      return jsonNoStore(
        {
          error:
            "Aucune adresse e-mail exploitable pour envoyer le lien de paiement du solde.",
        },
        { status: 400 }
      );
    }

    const adherentName =
      formatPersonDisplayName(
        typeof live.firstName === "string" ? live.firstName : undefined,
        typeof live.lastName === "string" ? live.lastName : undefined
      ) || "adhérent";
    const baseUrl = getAppBaseUrl(req);
    const preparedPayment = preparePaymentForRemainingCardCheckout(payment!);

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
        return jsonNoStore(
          { error: "Stripe n’a pas renvoyé d’URL de paiement." },
          { status: 502 }
        );
      }

      checkoutUrl = session.url;
      checkoutSessionId = session.id;

      await docRef.set(
        {
          status: "payment_requested",
          ...paymentToFirestoreUpdate(preparedPayment),
          stripeCheckoutSessionId: session.id,
          stripeCheckoutUrl: session.url,
          paymentEmailSentTo: formatRegistrationPaymentEmailsForStorage(paymentEmails),
          paymentRequestedAt: FieldValue.serverTimestamp(),
          paymentRequestedBy: auth.uid,
          updatedAt: FieldValue.serverTimestamp(),
        },
        { merge: true }
      );
    }

    await sendRemainingCardMail({
      paymentEmails,
      adherentName,
      remainingAmountCents: gate.remainingAmountCents,
      payment: preparedPayment,
      checkoutUrl,
      appOrigin: baseUrl,
    });

    logAuditAction(AUDIT_ACTIONS.CLUB_REGISTRATION_PAYMENT_REQUESTED, auth.uid, {
      resource: "clubRegistration",
      resourceId: id,
      details: {
        action: "request_remaining_card",
        remainingAmountCents: gate.remainingAmountCents,
        originalPaymentMethod: preparedPayment.paymentMethod,
        checkoutSessionId,
        reusedOpenCheckout: Boolean(reusedCheckoutUrl),
      },
      success: true,
    });

    return jsonNoStore(
      {
        success: true,
        payment: preparedPayment,
        remainingAmountCents: gate.remainingAmountCents,
        checkoutUrl,
        checkoutSessionId,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("[api/club/registration/payment/request-remaining-card POST]", error);
    return jsonNoStore(
      { error: "Impossible d’envoyer le lien CB pour le reste dû" },
      { status: 500 }
    );
  }
}
