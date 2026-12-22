/** @jest-environment node */

import { adminDb } from "@/lib/firebase-admin";
import { Timestamp } from "firebase-admin/firestore";
import {
  AUTH_EMAIL_IP_RATE_LIMIT_MAX,
  AUTH_EMAIL_RATE_LIMIT_MAX,
  AUTH_EMAIL_RATE_LIMIT_WINDOW_MS,
  checkAuthEmailAndIpRateLimit,
} from "./auth-email-rate-limit";

jest.mock("@/lib/firebase-admin", () => ({
  adminDb: {
    collection: jest.fn(() => ({ doc: (id: string) => id })),
    runTransaction: jest.fn(),
  },
}));

type Counter = { count: number; expiresAt: Timestamp };
type MockTransaction = {
  get: (id: string) => Promise<{ data: () => Counter | undefined }>;
  set: (id: string, value: Counter) => void;
};

describe("shared auth email quota", () => {
  const limits = new Map<string, Counter>();
  const run = adminDb.runTransaction as jest.Mock;
  const ip = "203.0.113.10";
  const email = "User@Example.com";
  let queue: Promise<unknown>;

  beforeEach(() => {
    jest.useFakeTimers().setSystemTime(new Date("2026-01-01T10:00:00Z"));
    limits.clear();
    queue = Promise.resolve();
    run.mockReset();
    // Simule la sérialisation des transactions et leur commit atomique.
    run.mockImplementation((fn: (tx: MockTransaction) => Promise<unknown>) => {
      const result = queue.then(async () => {
        const pending = new Map<string, Counter>();
        const value = await fn({
          get: async (id) => {
            if (pending.size) throw new Error("Transaction read after write");
            return { data: () => limits.get(id) };
          },
          set: (id, counter) => { pending.set(id, counter); },
        });
        pending.forEach((counter, id) => limits.set(id, counter));
        return value;
      });
      queue = result.catch(() => undefined);
      return result;
    });
  });

  afterEach(() => jest.useRealTimers());

  it("uses the same shared counter for concurrent requests with the same normalized email", async () => {
    const results = await Promise.all(
      Array.from({ length: 10 }, (_, i) =>
        checkAuthEmailAndIpRateLimit("password-reset", i % 2 ? email : " user@example.com ", "")
      )
    );
    expect(results.filter((result) => result.allowed)).toHaveLength(AUTH_EMAIL_RATE_LIMIT_MAX);
    expect([...limits.keys()]).toEqual([expect.stringMatching(/^[a-f0-9]{64}$/)]);
    expect([...limits.values()][0]).toEqual({
      count: 3,
      expiresAt: Timestamp.fromMillis(Date.now() + AUTH_EMAIL_RATE_LIMIT_WINDOW_MS),
    });
  });

  it("keeps the two operations separate and renews the expired window without deletion", async () => {
    for (let i = 0; i < AUTH_EMAIL_RATE_LIMIT_MAX; i++) {
      expect((await checkAuthEmailAndIpRateLimit("password-reset", email, ip)).allowed).toBe(true);
    }
    expect((await checkAuthEmailAndIpRateLimit("password-reset", email, ip)).allowed).toBe(false);
    expect((await checkAuthEmailAndIpRateLimit("verification", email, ip)).allowed).toBe(true);

    jest.advanceTimersByTime(AUTH_EMAIL_RATE_LIMIT_WINDOW_MS);
    const renewed = await checkAuthEmailAndIpRateLimit("password-reset", email, ip);
    expect(renewed).toEqual({
      allowed: true,
      remaining: AUTH_EMAIL_RATE_LIMIT_MAX - 1,
      resetAt: Date.now() + AUTH_EMAIL_RATE_LIMIT_WINDOW_MS,
    });
  });

  it("does not consume the email quota when the IP quota denies the request", async () => {
    for (let i = 0; i < AUTH_EMAIL_IP_RATE_LIMIT_MAX; i++) {
      expect((await checkAuthEmailAndIpRateLimit("password-reset", `user${i}@example.com`, ip)).allowed)
        .toBe(true);
    }
    expect((await checkAuthEmailAndIpRateLimit("password-reset", email, ip)).allowed).toBe(false);
    const result = await checkAuthEmailAndIpRateLimit("password-reset", email, "unknown");
    expect(result.remaining).toBe(AUTH_EMAIL_RATE_LIMIT_MAX - 1);
    expect(limits.size).toBe(AUTH_EMAIL_IP_RATE_LIMIT_MAX + 2);
  });

  it("does not fall back to a local quota if the shared store fails", async () => {
    run.mockRejectedValueOnce(new Error("Firestore unavailable"));
    await expect(checkAuthEmailAndIpRateLimit("verification", email, ip))
      .rejects.toThrow("Firestore unavailable");
    expect(limits.size).toBe(0);
  });
});
