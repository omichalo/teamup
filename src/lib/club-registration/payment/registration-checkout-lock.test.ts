/** @jest-environment node */
import {
  isRegistrationCheckoutLockHeld,
  RegistrationCheckoutLockBusyError,
  withRegistrationCheckoutLock,
} from "./registration-checkout-lock";

type DocData = Record<string, unknown>;

function createMemoryDb(initial: DocData) {
  let data = { ...initial };
  const db = {
    collection: () => ({
      doc: () => ({}),
    }),
    runTransaction: async (
      work: (tx: {
        get: () => Promise<{ exists: boolean; data: () => DocData }>;
        set: (_ref: unknown, update: DocData) => void;
      }) => Promise<unknown>
    ) =>
      work({
        get: async () => ({
          exists: true,
          data: () => data,
        }),
        set: (_ref, update) => {
          const next = { ...data, ...update };
          for (const [key, value] of Object.entries(update)) {
            if (value && typeof value === "object" && "isEqual" in (value as object)) {
              delete next[key];
            }
          }
          data = next;
        },
      }),
    snapshot: () => data,
  };
  return db;
}

describe("isRegistrationCheckoutLockHeld", () => {
  it("holds only while the expiry is still in the future", () => {
    expect(
      isRegistrationCheckoutLockHeld(
        { stripeCheckoutLockToken: "a", stripeCheckoutLockExpiresAtMs: 20 },
        10
      )
    ).toBe(true);
    expect(
      isRegistrationCheckoutLockHeld(
        { stripeCheckoutLockToken: "a", stripeCheckoutLockExpiresAtMs: 20 },
        20
      )
    ).toBe(false);
  });
});

describe("withRegistrationCheckoutLock", () => {
  it("runs the work and clears the lock afterwards", async () => {
    const db = createMemoryDb({});
    const result = await withRegistrationCheckoutLock(
      db as never,
      "reg_1",
      async () => "ok"
    );
    expect(result).toBe("ok");
    expect(db.snapshot().stripeCheckoutLockToken).toBeUndefined();
  });

  it("waits for an expired lock and rejects a still-held lock", async () => {
    const db = createMemoryDb({
      stripeCheckoutLockToken: "other",
      stripeCheckoutLockExpiresAtMs: Date.now() + 60_000,
    });
    await expect(
      withRegistrationCheckoutLock(db as never, "reg_1", async () => "nope", {
        waitMs: 40,
        pollMs: 10,
      })
    ).rejects.toBeInstanceOf(RegistrationCheckoutLockBusyError);
  });
});
