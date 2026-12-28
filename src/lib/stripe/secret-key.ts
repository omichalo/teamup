import { isProductionFirebaseProject } from "@/lib/firebase-admin-project";

function isLiveStripeSecretKey(value: string): boolean {
  return value.startsWith("sk_live_") || value.startsWith("rk_live_");
}

/** Lit STRIPE_SECRET_KEY et refuse les clés live hors projet Firebase de production. */
export function requireStripeSecretKey(): string {
  const value = process.env.STRIPE_SECRET_KEY?.trim();
  if (!value) {
    throw new Error("Missing environment variable: STRIPE_SECRET_KEY");
  }
  if (isLiveStripeSecretKey(value) && !isProductionFirebaseProject()) {
    throw new Error(
      "Stripe live secret keys are forbidden outside the production Firebase project"
    );
  }
  return value;
}
