import { createHmac, timingSafeEqual } from "node:crypto";

/** Fenêtre Stripe recommandée : 5 minutes. */
export const STRIPE_WEBHOOK_TOLERANCE_SECONDS = 5 * 60;

/**
 * Vérifie la signature Stripe (t + un ou plusieurs v1) et refuse un horodatage trop ancien.
 * Plusieurs v1 couvrent la rotation de secret.
 */
export function verifyStripeWebhookSignature(
  payload: string,
  signatureHeader: string | null,
  nowSeconds: number = Math.floor(Date.now() / 1000)
): boolean {
  if (!signatureHeader) {
    return false;
  }

  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!secret) {
    console.error("[stripe] STRIPE_WEBHOOK_SECRET manquant");
    return false;
  }

  const signatures: string[] = [];
  let timestamp: string | undefined;
  for (const part of signatureHeader.split(",")) {
    const [key, value] = part.split("=", 2);
    if (!key || !value) continue;
    if (key === "t") timestamp = value;
    if (key === "v1") signatures.push(value);
  }

  if (!timestamp || !/^\d+$/.test(timestamp) || signatures.length === 0) {
    return false;
  }

  const timestampSeconds = Number(timestamp);
  if (
    Math.abs(nowSeconds - timestampSeconds) > STRIPE_WEBHOOK_TOLERANCE_SECONDS
  ) {
    return false;
  }

  const expected = createHmac("sha256", secret)
    .update(`${timestamp}.${payload}`, "utf8")
    .digest("hex");
  const expectedBuffer = Buffer.from(expected);

  return signatures.some((signature) => {
    const actualBuffer = Buffer.from(signature);
    return (
      actualBuffer.length === expectedBuffer.length &&
      timingSafeEqual(actualBuffer, expectedBuffer)
    );
  });
}
