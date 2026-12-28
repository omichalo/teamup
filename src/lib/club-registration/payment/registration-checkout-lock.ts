import { randomUUID } from "node:crypto";
import { FieldValue, type Firestore } from "firebase-admin/firestore";

const COLLECTION = "clubRegistrations";
const LOCK_TTL_MS = 45_000;
const WAIT_MS = 20_000;
const POLL_MS = 150;

export class RegistrationCheckoutLockBusyError extends Error {
  constructor() {
    super("Un paiement est déjà en cours de préparation pour ce dossier.");
    this.name = "RegistrationCheckoutLockBusyError";
  }
}

export function isRegistrationCheckoutLockHeld(
  data: Record<string, unknown>,
  nowMs: number
): boolean {
  const token =
    typeof data.stripeCheckoutLockToken === "string"
      ? data.stripeCheckoutLockToken
      : null;
  const expiresAt =
    typeof data.stripeCheckoutLockExpiresAtMs === "number"
      ? data.stripeCheckoutLockExpiresAtMs
      : 0;
  return Boolean(token) && expiresAt > nowMs;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

async function tryAcquireRegistrationCheckoutLock(
  db: Firestore,
  registrationId: string,
  token: string,
  nowMs: number
): Promise<boolean> {
  const docRef = db.collection(COLLECTION).doc(registrationId);
  return db.runTransaction(async (tx) => {
    const snap = await tx.get(docRef);
    if (!snap.exists) return false;
    const data = (snap.data() ?? {}) as Record<string, unknown>;
    if (
      isRegistrationCheckoutLockHeld(data, nowMs) &&
      data.stripeCheckoutLockToken !== token
    ) {
      return false;
    }
    tx.set(
      docRef,
      {
        stripeCheckoutLockToken: token,
        stripeCheckoutLockExpiresAtMs: nowMs + LOCK_TTL_MS,
      },
      { merge: true }
    );
    return true;
  });
}

async function releaseRegistrationCheckoutLock(
  db: Firestore,
  registrationId: string,
  token: string
): Promise<void> {
  const docRef = db.collection(COLLECTION).doc(registrationId);
  await db.runTransaction(async (tx) => {
    const snap = await tx.get(docRef);
    const data = (snap.data() ?? {}) as Record<string, unknown>;
    if (data.stripeCheckoutLockToken !== token) return;
    tx.set(
      docRef,
      {
        stripeCheckoutLockToken: FieldValue.delete(),
        stripeCheckoutLockExpiresAtMs: FieldValue.delete(),
      },
      { merge: true }
    );
  });
}

/** Sérialise inspection, remplacement et persistance d’un Checkout d’adhésion. */
export async function withRegistrationCheckoutLock<T>(
  db: Firestore,
  registrationId: string,
  work: () => Promise<T>,
  options?: { waitMs?: number; pollMs?: number }
): Promise<T> {
  const token = randomUUID();
  const waitMs = options?.waitMs ?? WAIT_MS;
  const pollMs = options?.pollMs ?? POLL_MS;
  const deadline = Date.now() + waitMs;
  let acquired = false;
  while (Date.now() <= deadline) {
    acquired = await tryAcquireRegistrationCheckoutLock(
      db,
      registrationId,
      token,
      Date.now()
    );
    if (acquired) break;
    await sleep(pollMs);
  }
  if (!acquired) {
    throw new RegistrationCheckoutLockBusyError();
  }
  try {
    return await work();
  } finally {
    try {
      await releaseRegistrationCheckoutLock(db, registrationId, token);
    } catch (error) {
      console.error("[checkout-lock] release", error);
    }
  }
}
