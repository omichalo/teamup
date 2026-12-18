import { checkRateLimit } from "@/lib/auth/rate-limit";

export const AUTH_EMAIL_RATE_LIMIT_MAX = 3;
export const AUTH_EMAIL_RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000;

export type AuthEmailRateLimitScope = "password-reset" | "verification";

export function authEmailRateLimitKey(
  scope: AuthEmailRateLimitScope,
  email: string
): string {
  return `auth:${scope}:${email.trim().toLowerCase()}`;
}

export function checkAuthEmailRateLimit(
  scope: AuthEmailRateLimitScope,
  email: string
): ReturnType<typeof checkRateLimit> {
  return checkRateLimit(
    authEmailRateLimitKey(scope, email),
    AUTH_EMAIL_RATE_LIMIT_MAX,
    AUTH_EMAIL_RATE_LIMIT_WINDOW_MS
  );
}

/** Plafond par IP, plus large qu'une adresse, pour un réseau partagé du club. */
export const AUTH_EMAIL_IP_RATE_LIMIT_MAX = 30;

export function checkAuthEmailIpRateLimit(
  scope: AuthEmailRateLimitScope,
  ip: string
): ReturnType<typeof checkRateLimit> {
  return checkRateLimit(
    `auth:${scope}:ip:${ip}`,
    AUTH_EMAIL_IP_RATE_LIMIT_MAX,
    AUTH_EMAIL_RATE_LIMIT_WINDOW_MS
  );
}

/**
 * Consomme le quota e-mail et, si l'IP est connue, le quota IP.
 * À appeler avant toute recherche de compte.
 */
export function checkAuthEmailAndIpRateLimit(
  scope: AuthEmailRateLimitScope,
  email: string,
  ip: string
): ReturnType<typeof checkRateLimit> {
  const byEmail = checkAuthEmailRateLimit(scope, email);
  if (!ip || ip === "unknown") {
    return byEmail;
  }
  const byIp = checkAuthEmailIpRateLimit(scope, ip);
  if (!byEmail.allowed) return byEmail;
  return byIp;
}

export function authEmailRateLimitExceededMessage(resetAt: number): string {
  const minutes = Math.ceil((resetAt - Date.now()) / 1000 / 60);
  return `Veuillez patienter avant de renvoyer un email. Prochaine tentative possible dans ${minutes} minutes.`;
}
