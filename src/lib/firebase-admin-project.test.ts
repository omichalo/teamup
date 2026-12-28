import * as fs from "fs";
import * as os from "os";
import * as path from "path";
import {
  isProductionFirebaseProject,
  resolveEffectiveFirebaseAdminProjectId,
  resolveFirebaseAdminProjectId,
} from "@/lib/firebase-admin-project";

const ENV_KEYS = [
  "FIREBASE_WEBAPP_CONFIG",
  "GCLOUD_PROJECT",
  "GOOGLE_CLOUD_PROJECT",
  "FB_PROJECT_ID",
  "NEXT_PUBLIC_FIREBASE_PROJECT_ID",
  "GOOGLE_APPLICATION_CREDENTIALS",
] as const;

describe("resolveFirebaseAdminProjectId", () => {
  const original: Partial<Record<(typeof ENV_KEYS)[number], string | undefined>> =
    {};
  let serviceAccountPath: string | undefined;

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
    if (serviceAccountPath && fs.existsSync(serviceAccountPath)) {
      fs.unlinkSync(serviceAccountPath);
      serviceAccountPath = undefined;
    }
  });

  function writeServiceAccount(projectId: string): string {
    serviceAccountPath = path.join(
      os.tmpdir(),
      `teamup-sa-${projectId}-${Date.now()}.json`
    );
    fs.writeFileSync(
      serviceAccountPath,
      JSON.stringify({ project_id: projectId })
    );
    return serviceAccountPath;
  }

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

  it("uses the service account project when it matches the environment", () => {
    process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID = "sqyping-teamup-dev";
    process.env.GOOGLE_APPLICATION_CREDENTIALS = writeServiceAccount(
      "sqyping-teamup-dev"
    );
    expect(resolveEffectiveFirebaseAdminProjectId()).toBe("sqyping-teamup-dev");
  });

  it("rejects a service account whose project differs from the environment", () => {
    process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID = "sqyping-teamup";
    process.env.GOOGLE_APPLICATION_CREDENTIALS = writeServiceAccount(
      "sqyping-teamup-dev"
    );
    expect(() => resolveEffectiveFirebaseAdminProjectId()).toThrow(
      /Firebase project mismatch/
    );
    expect(() => isProductionFirebaseProject()).toThrow(
      /Firebase project mismatch/
    );
  });
});
