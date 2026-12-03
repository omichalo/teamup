import crypto from "node:crypto";
import { verifyStripeWebhookSignature } from "@/lib/club-registration/stripe";

const SECRET = "whsec_test_signature";
const PAYLOAD = JSON.stringify({ id: "evt_1", type: "checkout.session.completed" });
const NOW_MS = 1_700_000_000_000;

function signatureHeader(timestampSec: number, body = PAYLOAD): string {
  const expected = crypto
    .createHmac("sha256", SECRET)
    .update(`${timestampSec}.${body}`, "utf8")
    .digest("hex");
  return `t=${timestampSec},v1=${expected}`;
}

describe("verifyStripeWebhookSignature", () => {
  const previous = process.env.STRIPE_WEBHOOK_SECRET;

  beforeAll(() => {
    process.env.STRIPE_WEBHOOK_SECRET = SECRET;
  });

  afterAll(() => {
    if (previous === undefined) {
      delete process.env.STRIPE_WEBHOOK_SECRET;
    } else {
      process.env.STRIPE_WEBHOOK_SECRET = previous;
    }
  });

  it("accepte une signature récente", () => {
    const timestamp = Math.floor(NOW_MS / 1000);
    expect(verifyStripeWebhookSignature(PAYLOAD, signatureHeader(timestamp), NOW_MS)).toBe(
      true
    );
  });

  it("refuse un horodatage trop ancien", () => {
    const timestamp = Math.floor(NOW_MS / 1000) - 10 * 60;
    expect(verifyStripeWebhookSignature(PAYLOAD, signatureHeader(timestamp), NOW_MS)).toBe(
      false
    );
  });

  it("refuse une signature incorrecte", () => {
    const timestamp = Math.floor(NOW_MS / 1000);
    expect(
      verifyStripeWebhookSignature(PAYLOAD, `t=${timestamp},v1=${"ab".repeat(32)}`, NOW_MS)
    ).toBe(false);
  });
});
