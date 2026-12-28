import { FieldValue, type Firestore } from "firebase-admin/firestore";
import { AUDIT_ACTIONS, logAuditAction } from "@/lib/auth/audit-logger";
import { dispatchPaymentConfirmedEmail } from "@/lib/email/dispatch-payment-confirmed-email";
import { syncRosterAfterRegistrationChange } from "@/lib/championship/sync-after-registration";
import {
  isCheckoutSessionPaid,
  retrieveCheckoutSession,
  type RetrievedCheckoutSession,
} from "@/lib/stripe/checkout-session";
import {
  applyStripeCheckoutPaid,
  hasStripeCheckoutReceipt,
} from "./apply-stripe-checkout-paid";
import { normalizeRegistrationPayment } from "./normalize-payment";
import { paymentWriteWithSettlement } from "./settlement-firestore";
import { assignMissingActiveReceiptNumbersInTransaction } from "@/lib/club-registration/payment-documents/assign-receipt-numbers-in-transaction";
import { syncPaymentDocumentNumbersForRegistration } from "@/lib/club-registration/payment-documents/sync-document-numbers";

const COLLECTION = "clubRegistrations";

export async function confirmRegistrationCheckoutPaid(params: {
  db: Firestore;
  registrationId: string;
  session: {
    id?: string;
    payment_status?: string | null;
    amount_total?: number | null;
    invoice?: string | null;
    metadata?: Record<string, string>;
  };
  actorUid: string;
  eventId?: string;
}): Promise<{ ok: true; duplicate: boolean } | { ok: false; ignored: string }> {
  if (params.session.payment_status && !isCheckoutSessionPaid(params.session)) {
    return { ok: false, ignored: "checkout completed but payment not settled" };
  }

  if (!params.session.id) {
    return { ok: false, ignored: "missing checkout session id" };
  }

  const expectedRaw = params.session.metadata?.expectedAmountCents;
  if (
    expectedRaw &&
    /^\d+$/.test(expectedRaw) &&
    typeof params.session.amount_total === "number" &&
    params.session.amount_total !== Number(expectedRaw)
  ) {
    return { ok: false, ignored: "amount mismatch" };
  }

  const docRef = params.db.collection(COLLECTION).doc(params.registrationId);
  const applied = await params.db.runTransaction(async (tx) => {
    const snap = await tx.get(docRef);
    const existing = snap.data() ?? {};
    const storedSessionId =
      typeof existing.stripeCheckoutSessionId === "string"
        ? existing.stripeCheckoutSessionId
        : null;
    if (
      storedSessionId &&
      params.session.id &&
      storedSessionId !== params.session.id
    ) {
      return {
        duplicate: false,
        ignored: "stale checkout session",
        payment: null,
        markRegistrationPaid: false,
        existing,
        amountCents: 0,
      };
    }
    const amountTotal =
      typeof params.session.amount_total === "number"
        ? params.session.amount_total
        : undefined;
    const existingStatus =
      typeof existing.status === "string" ? existing.status : undefined;
    const result = applyStripeCheckoutPaid({
      payment: normalizeRegistrationPayment(existing),
      ...(existingStatus ? { existingStatus } : {}),
      ...(params.session.id ? { sessionId: params.session.id } : {}),
      ...(amountTotal != null ? { amountTotal } : {}),
    });

    if (result.duplicate) {
      return { ...result, existing, amountCents: amountTotal ?? 0 };
    }
    if (result.ignored) {
      return { ...result, existing, amountCents: 0 };
    }

    let paymentToWrite = result.payment;
    if (paymentToWrite) {
      const assigned = await assignMissingActiveReceiptNumbersInTransaction({
        tx,
        db: params.db,
        payment: paymentToWrite,
        registrationData: existing as Record<string, unknown>,
      });
      paymentToWrite = assigned.payment;
    }

    const paymentUpdate = paymentToWrite
      ? paymentWriteWithSettlement(paymentToWrite)
      : {};

    tx.set(
      docRef,
      {
        ...paymentUpdate,
        stripeCheckoutSessionId: params.session.id ?? null,
        stripeInvoiceId: params.session.invoice ?? null,
        stripePaymentUrl: null,
        updatedAt: FieldValue.serverTimestamp(),
      },
      { merge: true },
    );

    return {
      ...result,
      payment: paymentToWrite,
      existing,
      amountCents: amountTotal && amountTotal > 0 ? amountTotal : 0,
    };
  });

  if (applied.duplicate) {
    return { ok: true, duplicate: true };
  }
  if (applied.ignored) {
    return { ok: false, ignored: applied.ignored };
  }

  try {
    await syncPaymentDocumentNumbersForRegistration(
      params.db,
      params.registrationId,
    );
  } catch (numberError) {
    console.error("[stripe] document numbers", numberError);
  }

  logAuditAction(
    AUDIT_ACTIONS.CLUB_REGISTRATION_PAYMENT_CONFIRMED,
    params.actorUid,
    {
      resource: "clubRegistration",
      resourceId: params.registrationId,
      details: {
        eventId: params.eventId ?? null,
        checkoutSessionId: params.session.id,
        amountCents: applied.amountCents,
        settled: applied.markRegistrationPaid,
        checkoutKind: params.session.metadata?.checkoutKind ?? "full",
        donationCents: params.session.metadata?.donationCents,
        donationDiscountCents: params.session.metadata?.donationDiscountCents,
      },
      success: true,
    },
  );

  await syncRosterAfterRegistrationChange(params.db, params.registrationId);

  if (applied.amountCents > 0 && applied.markRegistrationPaid) {
    try {
      await dispatchPaymentConfirmedEmail({
        registrationId: params.registrationId,
        data: {
          ...applied.existing,
          stripeInvoiceId:
            params.session.invoice ?? applied.existing.stripeInvoiceId,
        },
        amountCents: applied.amountCents,
        source: "stripe",
      });
    } catch (emailError) {
      console.error("[stripe] payment confirmed email", emailError);
    }
  }

  return { ok: true, duplicate: false };
}

export async function reconcileRegistrationStripePayment(params: {
  db: Firestore;
  registrationId: string;
  actorUid: string;
}): Promise<void> {
  const snap = await params.db
    .collection(COLLECTION)
    .doc(params.registrationId)
    .get();
  if (!snap.exists) return;
  const data = snap.data() ?? {};
  const sessionId =
    typeof data.stripeCheckoutSessionId === "string"
      ? data.stripeCheckoutSessionId
      : null;
  if (!sessionId) return;
  const payment = normalizeRegistrationPayment(data);
  if (payment && hasStripeCheckoutReceipt(payment, sessionId)) {
    return;
  }
  try {
    const session = await retrieveCheckoutSession(sessionId);
    if (!sessionBelongsToRegistration(session, params.registrationId)) {
      return;
    }
    if (!isCheckoutSessionPaid(session)) {
      return;
    }
    await confirmRegistrationCheckoutPaid({
      db: params.db,
      registrationId: params.registrationId,
      session,
      actorUid: params.actorUid,
    });
  } catch (error) {
    console.error("[registration] stripe reconcile", error);
  }
}

/** True seulement si le reçu Stripe de cette session est déjà écrit sur le dossier. */
export async function registrationHasRecordedCheckout(params: {
  db: Firestore;
  registrationId: string;
  sessionId: string;
}): Promise<boolean> {
  const snap = await params.db
    .collection(COLLECTION)
    .doc(params.registrationId)
    .get();
  if (!snap.exists) return false;
  const payment = normalizeRegistrationPayment(snap.data() ?? {});
  return Boolean(
    payment && hasStripeCheckoutReceipt(payment, params.sessionId),
  );
}

/**
 * Après détection d’un Checkout payé, exige l’enregistrement durable.
 * Un échec de rapprochement ne doit pas autoriser un nouveau paiement.
 */
export async function requireRecordedPaidCheckout(params: {
  db: Firestore;
  registrationId: string;
  sessionId: string;
  actorUid: string;
}): Promise<boolean> {
  await reconcileRegistrationStripePayment(params);
  return registrationHasRecordedCheckout(params);
}

export async function reconcileRegistrationsStripePayments(params: {
  db: Firestore;
  registrationIds: string[];
  actorUid: string;
}): Promise<void> {
  for (const registrationId of params.registrationIds) {
    await reconcileRegistrationStripePayment({
      db: params.db,
      registrationId,
      actorUid: params.actorUid,
    });
  }
}

function sessionBelongsToRegistration(
  session: RetrievedCheckoutSession,
  registrationId: string,
): boolean {
  return (
    session.metadata.registrationId === registrationId ||
    session.client_reference_id === registrationId
  );
}
