import { requireStripeSecretKey } from "@/lib/stripe/secret-key";

const ENV_KEYS = [
  "STRIPE_SECRET_KEY",
  "FIREBASE_WEBAPP_CONFIG",
  "GCLOUD_PROJECT",
  "GOOGLE_CLOUD_PROJECT",
  "FB_PROJECT_ID",
  "NEXT_PUBLIC_FIREBASE_PROJECT_ID",
] as const;

describe("requireStripeSecretKey", () => {
  const original: Partial<Record<(typeof ENV_KEYS)[number], string | undefined>> =
    {};

  beforeEach(() => {
    for (const key of ENV_KEYS) {
      original[key] = process.env[key];
      delete process.env[key];
    }
  });

  afterEach(() => {
    for (const key of ENV_KEYS) {
      restore(key, original[key]);
    }
  });

  it("returns a test secret outside production", () => {
    process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID = "sqyping-teamup-dev";
    process.env.STRIPE_SECRET_KEY = "sk_test_ok";
    expect(requireStripeSecretKey()).toBe("sk_test_ok");
  });

  it("rejects a live secret outside production", () => {
    process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID = "sqyping-teamup-dev";
    process.env.STRIPE_SECRET_KEY = "sk_live_forbidden";
    expect(() => requireStripeSecretKey()).toThrow(/forbidden outside/);
  });

  it("rejects a restricted live secret outside production", () => {
    process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID = "sqyping-teamup-dev";
    process.env.STRIPE_SECRET_KEY = "rk_live_forbidden";
    expect(() => requireStripeSecretKey()).toThrow(/forbidden outside/);
  });

  it("allows a live secret on the production Firebase project", () => {
    process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID = "sqyping-teamup";
    process.env.STRIPE_SECRET_KEY = "sk_live_ok";
    expect(requireStripeSecretKey()).toBe("sk_live_ok");
  });

  it("throws when the secret is missing", () => {
    process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID = "sqyping-teamup-dev";
    expect(() => requireStripeSecretKey()).toThrow(
      "Missing environment variable: STRIPE_SECRET_KEY"
    );
  });
});

function restore(name: string, value: string | undefined): void {
  if (value === undefined) {
    delete process.env[name];
  } else {
    process.env[name] = value;
  }
}
