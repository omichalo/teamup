import {
  isProductionFirebaseProject,
  resolveFirebaseAdminProjectId,
} from "@/lib/firebase-admin-project";

const ENV_KEYS = [
  "FIREBASE_WEBAPP_CONFIG",
  "GCLOUD_PROJECT",
  "GOOGLE_CLOUD_PROJECT",
  "FB_PROJECT_ID",
  "NEXT_PUBLIC_FIREBASE_PROJECT_ID",
] as const;

describe("resolveFirebaseAdminProjectId", () => {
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
      const value = original[key];
      if (value === undefined) {
        delete process.env[key];
      } else {
        process.env[key] = value;
      }
    }
  });

  it("reads projectId from FIREBASE_WEBAPP_CONFIG first", () => {
    process.env.FIREBASE_WEBAPP_CONFIG = JSON.stringify({
      projectId: "sqyping-teamup-dev",
    });
    process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID = "ignored";
    expect(resolveFirebaseAdminProjectId()).toBe("sqyping-teamup-dev");
  });

  it("falls back to GCLOUD_PROJECT then explicit ids", () => {
    process.env.GCLOUD_PROJECT = "from-gcloud";
    expect(resolveFirebaseAdminProjectId()).toBe("from-gcloud");
  });

  it("throws instead of falling back to production", () => {
    expect(() => resolveFirebaseAdminProjectId()).toThrow(
      /Firebase project id manquant/
    );
  });

  it("detects the production Firebase project", () => {
    process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID = "sqyping-teamup";
    expect(isProductionFirebaseProject()).toBe(true);
    process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID = "sqyping-teamup-dev";
    expect(isProductionFirebaseProject()).toBe(false);
  });
});
