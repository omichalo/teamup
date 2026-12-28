import {
  inspectStoredCheckoutSession,
  isCheckoutSessionOpen,
  isCheckoutSessionPaid,
  retrieveCheckoutSession,
  storedPaidSessionBlocksNewCheckout,
} from "./checkout-session";

describe("checkout session helpers", () => {
  it("treats paid and no_payment_required as paid", () => {
    expect(isCheckoutSessionPaid({ payment_status: "paid" })).toBe(true);
    expect(isCheckoutSessionPaid({ payment_status: "no_payment_required" })).toBe(
      true
    );
    expect(isCheckoutSessionPaid({ payment_status: "unpaid" })).toBe(false);
    expect(isCheckoutSessionPaid({})).toBe(false);
  });

  it("reuses only an open session that still has a URL", () => {
    expect(
      isCheckoutSessionOpen({ status: "open", url: "https://checkout.stripe.com/c/pay/cs_test" })
    ).toBe(true);
    expect(isCheckoutSessionOpen({ status: "complete", url: "https://checkout.stripe.com" })).toBe(
      false
    );
    expect(isCheckoutSessionOpen({ status: "open", url: null })).toBe(false);
  });

  it("blocks a new checkout only when a paid session leaves nothing to pay", () => {
    expect(storedPaidSessionBlocksNewCheckout(false)).toBe(true);
    expect(storedPaidSessionBlocksNewCheckout(true)).toBe(false);
  });
});

describe("retrieveCheckoutSession", () => {
  const originalFetch = global.fetch;
  const originalKey = process.env.STRIPE_SECRET_KEY;

  beforeEach(() => {
    process.env.STRIPE_SECRET_KEY = "sk_test_retrieve";
  });

  afterEach(() => {
    global.fetch = originalFetch;
    process.env.STRIPE_SECRET_KEY = originalKey;
  });

  it("maps a paid Checkout session from Stripe", async () => {
    global.fetch = jest.fn(async () => {
      return {
        ok: true,
        json: async () => ({
          id: "cs_test_paid",
          url: null,
          status: "complete",
          payment_status: "paid",
          amount_total: 3950,
          client_reference_id: "ord_1",
          invoice: "in_1",
          metadata: { kind: "equipment", orderId: "ord_1" },
        }),
      } as Response;
    });

    await expect(retrieveCheckoutSession("cs_test_paid")).resolves.toEqual({
      id: "cs_test_paid",
      url: null,
      status: "complete",
      payment_status: "paid",
      amount_total: 3950,
      client_reference_id: "ord_1",
      invoice: "in_1",
      metadata: { kind: "equipment", orderId: "ord_1" },
    });
  });

  it("rejects a session id that is not a Checkout session", async () => {
    await expect(retrieveCheckoutSession("pi_123")).rejects.toThrow(
      "Session Stripe invalide"
    );
  });

  it("inspects a stored paid session without trusting the browser return", async () => {
    global.fetch = jest.fn(async () => {
      return {
        ok: true,
        json: async () => ({
          id: "cs_test_paid",
          url: null,
          status: "complete",
          payment_status: "paid",
          amount_total: 3950,
          client_reference_id: "ord_1",
          invoice: null,
          metadata: { kind: "equipment", orderId: "ord_1" },
        }),
      } as Response;
    });

    await expect(inspectStoredCheckoutSession("cs_test_paid")).resolves.toMatchObject({
      kind: "paid",
    });
  });
});
