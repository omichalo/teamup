/** @jest-environment node */
import { requireRecordedPaidCheckout } from "./confirm-stripe-checkout-session";
import { retrieveCheckoutSession } from "@/lib/stripe/checkout-session";

jest.mock("@/lib/stripe/checkout-session", () => ({
  retrieveCheckoutSession: jest.fn(),
  isCheckoutSessionPaid: (session: { payment_status?: string | null }) =>
    session.payment_status === "paid",
}));

jest.mock("@/lib/auth/audit-logger", () => ({
  AUDIT_ACTIONS: { CLUB_REGISTRATION_PAYMENT_CONFIRMED: "payment_confirmed" },
  logAuditAction: jest.fn(),
}));

jest.mock("@/lib/email/dispatch-payment-confirmed-email", () => ({
  dispatchPaymentConfirmedEmail: jest.fn(),
}));

jest.mock("@/lib/championship/sync-after-registration", () => ({
  syncRosterAfterRegistrationChange: jest.fn(),
}));

jest.mock("@/lib/club-registration/payment-documents/sync-document-numbers", () => ({
  syncPaymentDocumentNumbersForRegistration: jest.fn(),
}));

const retrieve = jest.mocked(retrieveCheckoutSession);

beforeEach(() => {
  retrieve.mockReset();
});

function dbWith(data: Record<string, unknown>) {
  return {
    collection: () => ({
      doc: () => ({
        get: async () => ({
          exists: true,
          data: () => data,
        }),
      }),
    }),
  };
}

describe("requireRecordedPaidCheckout", () => {
  it("refuse de poursuivre si le reçu Stripe n’est pas écrit", async () => {
    retrieve.mockRejectedValue(new Error("stripe down"));
    const recorded = await requireRecordedPaidCheckout({
      db: dbWith({
        stripeCheckoutSessionId: "cs_paid",
        payment: {
          totalAmountCents: 1000,
          assistanceTotalAmountCents: 0,
          amountToPayCents: 1000,
          aids: [],
          paymentMethod: "card",
          paymentInstallments: 1,
          expectedPayments: [],
          receivedPayments: [],
          paidAmountCents: 0,
          remainingAmountCents: 1000,
          paymentStatus: "waiting_payment",
        },
      }) as never,
      registrationId: "reg_1",
      sessionId: "cs_paid",
      actorUid: "user_1",
    });
    expect(recorded).toBe(false);
  });

  it("accepte un reçu déjà enregistré pour cette session", async () => {
    const recorded = await requireRecordedPaidCheckout({
      db: dbWith({
        stripeCheckoutSessionId: "cs_paid",
        payment: {
          totalAmountCents: 1000,
          assistanceTotalAmountCents: 0,
          amountToPayCents: 1000,
          aids: [],
          paymentMethod: "card",
          paymentInstallments: 1,
          expectedPayments: [],
          receivedPayments: [
            {
              id: "rcv_stripe",
              method: "card",
              label: "Carte",
              amountCents: 1000,
              receivedAt: "2026-12-28T00:00:00.000Z",
              recordedBy: "stripe",
              note: "Checkout cs_paid",
            },
          ],
          paidAmountCents: 1000,
          remainingAmountCents: 0,
          paymentStatus: "paid",
        },
      }) as never,
      registrationId: "reg_1",
      sessionId: "cs_paid",
      actorUid: "user_1",
    });
    expect(recorded).toBe(true);
    expect(retrieve).not.toHaveBeenCalled();
  });
});
