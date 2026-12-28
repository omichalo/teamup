/** @jest-environment node */
import { persistRemainingCardCheckout } from "./persist-remaining-card-checkout";
import type { RegistrationPayment } from "./types";

function payment(overrides: Partial<RegistrationPayment> = {}): RegistrationPayment {
  return {
    totalAmountCents: 20_700,
    assistanceTotalAmountCents: 0,
    amountToPayCents: 20_700,
    aids: [],
    paymentMethod: "cheque",
    paymentInstallments: 2,
    expectedPayments: [
      {
        id: "exp_1",
        method: "cheque",
        label: "Chèque 2/2",
        expectedAmountCents: 10_000,
        status: "expected",
      },
    ],
    receivedPayments: [
      {
        id: "rcv_1",
        method: "cheque",
        label: "Chèque 1/2",
        amountCents: 10_700,
        receivedAt: "2026-12-01T00:00:00.000Z",
        recordedBy: "staff",
      },
    ],
    paidAmountCents: 10_700,
    remainingAmountCents: 10_000,
    paymentStatus: "partially_paid",
    ...overrides,
  };
}

function createDb(initial: Record<string, unknown>) {
  let data = { ...initial };
  return {
    runTransaction: async (
      work: (tx: {
        get: () => Promise<{ exists: boolean; data: () => Record<string, unknown> }>;
        set: (_ref: unknown, update: Record<string, unknown>) => void;
      }) => Promise<unknown>
    ) =>
      work({
        get: async () => ({ exists: true, data: () => data }),
        set: (_ref, update) => {
          data = { ...data, ...update };
        },
      }),
    snapshot: () => data,
  };
}

describe("persistRemainingCardCheckout", () => {
  it("écrit le paiement préparé même lorsque la session est réutilisée", async () => {
    const db = createDb({
      status: "payment_requested",
      payment: payment(),
    });
    const result = await persistRemainingCardCheckout({
      db: db as never,
      docRef: {} as never,
      actorUid: "staff_1",
      checkoutSessionId: "cs_reuse",
      checkoutUrl: "https://checkout.stripe.test/reuse",
      paymentEmails: ["membre@example.test"],
      expectedRemainingCents: 10_000,
    });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.payment.expectedPayments.every((line) => line.status !== "expected")).toBe(
      true
    );
    expect(db.snapshot().stripeCheckoutSessionId).toBe("cs_reuse");
    const stored = db.snapshot().payment as RegistrationPayment;
    expect(stored.expectedPayments.every((line) => line.status !== "expected")).toBe(true);
  });

  it("refuse d’écraser un dossier dont le reste dû a changé", async () => {
    const db = createDb({
      status: "paid",
      payment: payment({
        remainingAmountCents: 0,
        paidAmountCents: 20_700,
        paymentStatus: "paid",
      }),
    });
    const result = await persistRemainingCardCheckout({
      db: db as never,
      docRef: {} as never,
      actorUid: "staff_1",
      checkoutSessionId: "cs_reuse",
      checkoutUrl: "https://checkout.stripe.test/reuse",
      paymentEmails: ["membre@example.test"],
      expectedRemainingCents: 10_000,
    });
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.status).toBe(409);
    expect(db.snapshot().stripeCheckoutSessionId).toBeUndefined();
  });
});
