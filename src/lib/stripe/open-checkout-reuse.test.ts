import {
  expireOpenCheckoutIfAmountChanged,
  openCheckoutAmountCents,
  openCheckoutMatchesRequestedAmount,
} from "./open-checkout-reuse";
import { expireCheckoutSession } from "./checkout-session";

jest.mock("./checkout-session", () => {
  const actual = jest.requireActual(
    "./checkout-session"
  ) as typeof import("./checkout-session");
  return {
    ...actual,
    expireCheckoutSession: jest.fn(),
  };
});

const expire = jest.mocked(expireCheckoutSession);

describe("open checkout reuse", () => {
  beforeEach(() => expire.mockReset());

  it("lit amount_total, puis expectedAmountCents", () => {
    expect(
      openCheckoutAmountCents({
        amount_total: 6000,
        metadata: { expectedAmountCents: "10000" },
      })
    ).toBe(6000);
    expect(
      openCheckoutAmountCents({
        amount_total: null,
        metadata: { expectedAmountCents: "6000" },
      })
    ).toBe(6000);
    expect(
      openCheckoutAmountCents({ amount_total: null, metadata: {} })
    ).toBeNull();
  });

  it("refuse de réutiliser une session dont le montant a changé", () => {
    expect(
      openCheckoutMatchesRequestedAmount(
        { amount_total: 10000, metadata: {} },
        6000
      )
    ).toBe(false);
    expect(
      openCheckoutMatchesRequestedAmount(
        { amount_total: 6000, metadata: {} },
        6000
      )
    ).toBe(true);
  });

  it("expire la session ouverte quand le reste à payer a baissé", async () => {
    expire.mockResolvedValue({
      id: "cs_test_old",
      url: null,
      status: "expired",
      payment_status: "unpaid",
      amount_total: 10000,
      client_reference_id: null,
      invoice: null,
      metadata: {},
    });

    await expect(
      expireOpenCheckoutIfAmountChanged({
        session: {
          id: "cs_test_old",
          url: "https://checkout.stripe.com/c/pay/cs_test_old",
          status: "open",
          payment_status: "unpaid",
          amount_total: 10000,
          client_reference_id: null,
          invoice: null,
          metadata: {},
        },
        requestedCents: 6000,
      })
    ).resolves.toBe("replaced");
    expect(expire).toHaveBeenCalledWith("cs_test_old");
  });

  it("expire une session dont le montant est inconnu", async () => {
    expire.mockResolvedValue({
      id: "cs_test_unknown",
      url: null,
      status: "expired",
      payment_status: "unpaid",
      amount_total: null,
      client_reference_id: null,
      invoice: null,
      metadata: {},
    });

    await expect(
      expireOpenCheckoutIfAmountChanged({
        session: {
          id: "cs_test_unknown",
          url: "https://checkout.stripe.com/c/pay/cs_test_unknown",
          status: "open",
          payment_status: "unpaid",
          amount_total: null,
          client_reference_id: null,
          invoice: null,
          metadata: {},
        },
        requestedCents: 6000,
      })
    ).resolves.toBe("replaced");
  });

  it("signale un paiement concurrent pendant l’expiration", async () => {
    expire.mockResolvedValue({
      id: "cs_test_paid",
      url: null,
      status: "complete",
      payment_status: "paid",
      amount_total: 10000,
      client_reference_id: null,
      invoice: null,
      metadata: {},
    });

    await expect(
      expireOpenCheckoutIfAmountChanged({
        session: {
          id: "cs_test_paid",
          url: "https://checkout.stripe.com/c/pay/cs_test_paid",
          status: "open",
          payment_status: "unpaid",
          amount_total: 10000,
          client_reference_id: null,
          invoice: null,
          metadata: {},
        },
        requestedCents: 6000,
      })
    ).resolves.toBe("paid");
  });

  it("ne ferme pas une session dont le montant correspond encore", async () => {
    await expect(
      expireOpenCheckoutIfAmountChanged({
        session: {
          id: "cs_test_same",
          url: "https://checkout.stripe.com/c/pay/cs_test_same",
          status: "open",
          payment_status: "unpaid",
          amount_total: 6000,
          client_reference_id: null,
          invoice: null,
          metadata: {},
        },
        requestedCents: 6000,
      })
    ).resolves.toBe("reuse");
    expect(expire).not.toHaveBeenCalled();
  });
});
