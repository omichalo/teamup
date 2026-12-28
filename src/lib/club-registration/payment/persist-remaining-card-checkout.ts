import {
  FieldValue,
  type DocumentReference,
  type Firestore,
} from "firebase-admin/firestore";
import {
  assertCanRequestRemainingCardPayment,
  preparePaymentForRemainingCardCheckout,
} from "@/lib/club-registration/payment/create-remaining-balance-checkout";
import {
  normalizeRegistrationPayment,
  paymentToFirestoreUpdate,
} from "@/lib/club-registration/payment/normalize-payment";
import { formatRegistrationPaymentEmailsForStorage } from "@/lib/club-registration/resolve-registration-contact-email";
import type { RegistrationPayment } from "@/lib/club-registration/payment/types";

export type PersistRemainingCardCheckoutResult =
  | {
      ok: true;
      payment: RegistrationPayment;
      remainingAmountCents: number;
    }
  | { ok: false; status: number; error: string };

/**
 * Relit le dossier et écrit le paiement préparé, y compris si la session
 * Stripe est réutilisée. Un encaissement concurrent n’est pas écrasé.
 */
export async function persistRemainingCardCheckout(params: {
  db: Firestore;
  docRef: DocumentReference;
  actorUid: string;
  checkoutSessionId: string;
  checkoutUrl: string;
  paymentEmails: string[];
  expectedRemainingCents: number;
}): Promise<PersistRemainingCardCheckoutResult> {
  return params.db.runTransaction(async (tx) => {
    const snap = await tx.get(params.docRef);
    if (!snap.exists) {
      return { ok: false, status: 404, error: "Dossier introuvable" };
    }
    const live = (snap.data() ?? {}) as Record<string, unknown>;
    const payment = normalizeRegistrationPayment(live);
    const gate = assertCanRequestRemainingCardPayment({
      payment,
      registrationData: live,
    });
    if (!gate.ok) {
      return { ok: false, status: 409, error: gate.error };
    }
    if (gate.remainingAmountCents !== params.expectedRemainingCents) {
      return {
        ok: false,
        status: 409,
        error: "Le reste dû a changé. Relancez la demande de paiement.",
      };
    }
    const preparedPayment = preparePaymentForRemainingCardCheckout(payment!);
    tx.set(
      params.docRef,
      {
        status: "payment_requested",
        ...paymentToFirestoreUpdate(preparedPayment),
        stripeCheckoutSessionId: params.checkoutSessionId,
        stripeCheckoutUrl: params.checkoutUrl,
        paymentEmailSentTo: formatRegistrationPaymentEmailsForStorage(
          params.paymentEmails
        ),
        paymentRequestedAt: FieldValue.serverTimestamp(),
        paymentRequestedBy: params.actorUid,
        updatedAt: FieldValue.serverTimestamp(),
      },
      { merge: true }
    );
    return {
      ok: true,
      payment: preparedPayment,
      remainingAmountCents: gate.remainingAmountCents,
    };
  });
}
