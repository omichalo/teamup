import { spawnSync } from "child_process";
import path from "path";

const SCRIPT = path.join(process.cwd(), "scripts/assert-ci-staging-env.mjs");

const STAGING_ENV: Record<string, string> = {
  NEXT_PUBLIC_FIREBASE_API_KEY: "staging-key",
  NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN: "sqyping-teamup-dev.firebaseapp.com",
  NEXT_PUBLIC_FIREBASE_PROJECT_ID: "sqyping-teamup-dev",
  NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET: "sqyping-teamup-dev.firebasestorage.app",
  NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID: "544871588374",
  NEXT_PUBLIC_FIREBASE_APP_ID: "1:544871588374:web:095f855304c8684c78cb37",
  NEXT_PUBLIC_APP_URL:
    "https://teamup-staging--sqyping-teamup-dev.us-east4.hosted.app",
  APP_URL: "https://teamup-staging--sqyping-teamup-dev.us-east4.hosted.app",
};

function runAssert(env: Record<string, string | undefined>) {
  return spawnSync(process.execPath, [SCRIPT], {
    encoding: "utf8",
    env: { ...process.env, ...env },
  });
}

describe("assert-ci-staging-env", () => {
  it("accepts a complete staging configuration", () => {
    const result = runAssert(STAGING_ENV);
    expect(result.status).toBe(0);
    expect(result.stdout).toContain("sqyping-teamup-dev");
  });

  it("rejects a production storage bucket even when the project id is staging", () => {
    const result = runAssert({
      ...STAGING_ENV,
      NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET: "sqyping-teamup.firebasestorage.app",
    });
    expect(result.status).toBe(1);
    expect(result.stderr).toContain("STORAGE_BUCKET");
  });

  it("rejects a missing staging API key", () => {
    const result = runAssert({
      ...STAGING_ENV,
      NEXT_PUBLIC_FIREBASE_API_KEY: "",
    });
    expect(result.status).toBe(1);
    expect(result.stderr).toContain("NEXT_PUBLIC_FIREBASE_API_KEY");
  });
});
