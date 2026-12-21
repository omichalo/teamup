import { createHmac } from "node:crypto";
import {
  STRIPE_WEBHOOK_TOLERANCE_SECONDS,
  verifyStripeWebhookSignature,
} from "@/lib/club-registration/stripe-webhook-signature";

const SECRET = "whsec_test_secret";
const PAYLOAD = '{"id":"evt_1","type":"checkout.session.completed"}';

function sign(payload: string, timestamp: number, secret = SECRET): string {
  const digest = createHmac("sha256", secret)
    .update(`${timestamp}.${payload}`, "utf8")
    .digest("hex");
  return `t=${timestamp},v1=${digest}`;
}

describe("verifyStripeWebhookSignature", () => {
  const now = 1_700_000_000;

  beforeEach(() => {
    process.env.STRIPE_WEBHOOK_SECRET = SECRET;
  });

  afterEach(() => {
    delete process.env.STRIPE_WEBHOOK_SECRET;
  });

  it("accepte une signature récente", () => {
    expect(verifyStripeWebhookSignature(PAYLOAD, sign(PAYLOAD, now), now)).toBe(
      true
    );
  });

  it("accepte l'un des v1 pendant une rotation de secret", () => {
    const current = sign(PAYLOAD, now);
    const previous = sign(PAYLOAD, now, "whsec_previous");
    const header = `${previous},v1=${current.split("v1=")[1]}`;
    expect(verifyStripeWebhookSignature(PAYLOAD, header, now)).toBe(true);
  });

  it("refuse un horodatage au-delà de la tolérance", () => {
    const stale = now - STRIPE_WEBHOOK_TOLERANCE_SECONDS - 1;
    expect(verifyStripeWebhookSignature(PAYLOAD, sign(PAYLOAD, stale), now)).toBe(
      false
    );
  });

  it("refuse une signature incorrecte ou un secret absent", () => {
    expect(
      verifyStripeWebhookSignature(PAYLOAD, `t=${now},v1=abcd`, now)
    ).toBe(false);
    delete process.env.STRIPE_WEBHOOK_SECRET;
    expect(verifyStripeWebhookSignature(PAYLOAD, sign(PAYLOAD, now), now)).toBe(
      false
    );
  });
});
