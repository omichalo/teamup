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

const COLLECTION = "clubRegistrations";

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
    let storedKind: "none" | "paid" | "open" | "other" = "none";
    let openCheckoutUrl: string | null = null;
    try {
      const stored = await inspectStoredCheckoutSession(storedSessionId);
      storedKind = stored.kind;
      if (stored.kind === "open") {
        openCheckoutUrl = stored.url;
      }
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
    const afterInspect = storedKind === "paid" ? await docRef.get() : refreshed;
    const live = afterInspect.data() ?? data;
    const payment = normalizeRegistrationPayment(live);
    const gate = assertCanRequestRemainingCardPayment({
      payment,
      registrationData: live as Record<string, unknown>,
    });
    if (!gate.ok) {
      return jsonNoStore(
        { error: gate.error },
        { status: storedKind === "paid" ? 409 : 400 }
      );
    }
    if (openCheckoutUrl) {
      return jsonNoStore(
        { success: true, checkoutUrl: openCheckoutUrl },
        { status: 200 }
      );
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
    const successUrl = `${baseUrl}/club/mes-inscriptions?payment=success&registration=${encodeURIComponent(id)}`;
    const cancelUrl = `${baseUrl}/club/mes-inscriptions?payment=cancelled&registration=${encodeURIComponent(id)}`;

    const preparedPayment = preparePaymentForRemainingCardCheckout(payment!);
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

    const mail = buildRemainingBalancePaymentEmail({
      adherentName,
      remainingAmountCents: gate.remainingAmountCents,
      paidAmountCents: preparedPayment.paidAmountCents,
      amountToPayCents: preparedPayment.amountToPayCents,
      checkoutUrl: session.url,
      appOrigin: baseUrl,
      originalPaymentMethod: preparedPayment.paymentMethod,
    });

    await sendMail({
      to: paymentEmails,
      subject: buildRemainingBalancePaymentEmailSubject(adherentName),
      html: mail.html,
      text: mail.text,
      attachments: [getSqyPingLogoAttachment()],
    });

    logAuditAction(AUDIT_ACTIONS.CLUB_REGISTRATION_PAYMENT_REQUESTED, auth.uid, {
      resource: "clubRegistration",
      resourceId: id,
      details: {
        action: "request_remaining_card",
        remainingAmountCents: gate.remainingAmountCents,
        originalPaymentMethod: preparedPayment.paymentMethod,
        checkoutSessionId: session.id,
      },
      success: true,
    });

    return jsonNoStore(
      {
        success: true,
        payment: preparedPayment,
        remainingAmountCents: gate.remainingAmountCents,
        checkoutUrl: session.url,
        checkoutSessionId: session.id,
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
