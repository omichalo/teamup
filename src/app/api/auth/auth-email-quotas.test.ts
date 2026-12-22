/** @jest-environment node */

import { adminAuth } from "@/lib/firebase-admin";
import { checkAuthEmailAndIpRateLimit } from "@/lib/auth/auth-email-rate-limit";
import { sendMail } from "@/lib/mailer";
import { POST as passwordReset } from "./send-password-reset/route";
import { POST as verification } from "./send-verification/route";

jest.mock("@/lib/firebase-admin", () => ({
  adminAuth: { getUserByEmail: jest.fn() },
}));
jest.mock("@/lib/auth/auth-email-rate-limit", () => ({
  checkAuthEmailAndIpRateLimit: jest.fn(),
  authEmailRateLimitExceededMessage: () => "Veuillez patienter",
}));
jest.mock("@/lib/auth/csrf-utils", () => ({ validateOrigin: () => true }));
jest.mock("@/lib/auth/resolve-app-origin", () => ({
  resolveAppOrigin: () => "http://localhost:3000",
  isAuthOriginDebugEnabled: () => false,
}));
jest.mock("@/lib/email/logo-attachment", () => ({ getSqyPingLogoAttachment: jest.fn() }));
jest.mock("@/lib/mailer", () => ({ sendMail: jest.fn() }));

describe.each([
  ["password-reset", passwordReset],
  ["verification", verification],
] as const)("%s shared quota", (operation, handler) => {
  const consume = jest.mocked(checkAuthEmailAndIpRateLimit);

  function request() {
    return new Request("http://localhost:3000/api/auth/email", {
      method: "POST",
      body: JSON.stringify({ email: "user@example.com" }),
    });
  }

  beforeEach(() => jest.clearAllMocks());

  it("awaits the quota before looking up an account, and returns 429 when denied", async () => {
    let finish!: (quota: Awaited<ReturnType<typeof consume>>) => void;
    let onCheck!: () => void;
    const checked = new Promise<void>((resolve) => { onCheck = resolve; });
    consume.mockImplementationOnce(() => {
      onCheck();
      return new Promise((resolve) => { finish = resolve; });
    });

    const response = handler(request());
    await checked;
    expect(consume).toHaveBeenCalledWith(operation, "user@example.com", expect.any(String));
    expect(adminAuth.getUserByEmail).not.toHaveBeenCalled();
    finish({ allowed: false, remaining: 0, resetAt: Date.now() + 60_000 });
    expect((await response).status).toBe(429);
    expect(adminAuth.getUserByEmail).not.toHaveBeenCalled();
    expect(sendMail).not.toHaveBeenCalled();
  });

  it("does not look up an account or send an email when Firestore is unavailable", async () => {
    const log = jest.spyOn(console, "error").mockImplementation(() => {});
    try {
      consume.mockRejectedValueOnce(new Error("Unavailable"));
      expect((await handler(request())).status).toBe(500);
      expect(adminAuth.getUserByEmail).not.toHaveBeenCalled();
      expect(sendMail).not.toHaveBeenCalled();
    } finally {
      log.mockRestore();
    }
  });
});
