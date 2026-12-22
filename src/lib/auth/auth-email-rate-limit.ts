import { createHash } from "node:crypto";
import { Timestamp, type DocumentData } from "firebase-admin/firestore";
import { adminDb } from "@/lib/firebase-admin";

export const AUTH_EMAIL_RATE_LIMIT_MAX = 3;
export const AUTH_EMAIL_IP_RATE_LIMIT_MAX = 30;
export const AUTH_EMAIL_RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000;

type AuthEmailRateLimitScope = "password-reset" | "verification";
type Quota = { allowed: boolean; remaining: number; resetAt: number };

function counterId(
  scope: AuthEmailRateLimitScope,
  dimension: "email" | "ip",
  value: string
): string {
  // Ni l'adresse e-mail ni l'IP ne sont conservées en clair dans Firestore.
  return createHash("sha256")
    .update(JSON.stringify([scope, dimension, value]))
    .digest("hex");
}

function nextQuota(data: DocumentData | undefined, max: number, now: number): Quota {
  if (!data) {
    return { allowed: true, remaining: max - 1, resetAt: now + AUTH_EMAIL_RATE_LIMIT_WINDOW_MS };
  }
  const { count, expiresAt } = data;
  if (!Number.isSafeInteger(count) || count < 1 || !(expiresAt instanceof Timestamp)) {
    throw new Error("Invalid auth email quota counter");
  }
  const resetAt = expiresAt.toMillis();
  // Le quota repart même si Firestore n'a pas encore supprimé le document (TTL).
  if (now >= resetAt) {
    return { allowed: true, remaining: max - 1, resetAt: now + AUTH_EMAIL_RATE_LIMIT_WINDOW_MS };
  }
  return count < max
    ? { allowed: true, remaining: max - count - 1, resetAt }
    : { allowed: false, remaining: 0, resetAt };
}

function counterData(quota: Quota, max: number) {
  return { count: max - quota.remaining, expiresAt: Timestamp.fromMillis(quota.resetAt) };
}

/** À attendre avant la recherche de compte. Pas de repli local en cas d'erreur Firestore. */
export async function checkAuthEmailAndIpRateLimit(
  scope: AuthEmailRateLimitScope,
  email: string,
  ip: string
): Promise<Quota> {
  const counters = adminDb.collection("authEmailRateLimits");
  const emailRef = counters.doc(counterId(scope, "email", email.trim().toLowerCase()));
  const ipRef = ip && ip !== "unknown" ? counters.doc(counterId(scope, "ip", ip)) : null;

  return adminDb.runTransaction(async (transaction) => {
    const now = Date.now();
    const ipQuota = ipRef
      ? nextQuota((await transaction.get(ipRef)).data(), AUTH_EMAIL_IP_RATE_LIMIT_MAX, now)
      : null;
    if (ipQuota && !ipQuota.allowed) return ipQuota;

    const emailQuota = nextQuota(
      (await transaction.get(emailRef)).data(),
      AUTH_EMAIL_RATE_LIMIT_MAX,
      now
    );

    // Firestore exige toutes les lectures avant les écritures.
    if (ipRef && ipQuota) {
      transaction.set(ipRef, counterData(ipQuota, AUTH_EMAIL_IP_RATE_LIMIT_MAX));
    }
    if (emailQuota.allowed) {
      transaction.set(emailRef, counterData(emailQuota, AUTH_EMAIL_RATE_LIMIT_MAX));
    }
    return emailQuota;
  });
}

export function authEmailRateLimitExceededMessage(resetAt: number): string {
  const minutes = Math.max(1, Math.ceil((resetAt - Date.now()) / 60_000));
  return `Veuillez patienter avant de renvoyer un email. Prochaine tentative possible dans ${minutes} minutes.`;
}
