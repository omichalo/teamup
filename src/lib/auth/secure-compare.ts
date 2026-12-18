import { timingSafeEqual } from "node:crypto";

/** Comparaison en temps constant. Les longueurs différentes sont refusées. */
export function secureCompare(left: string, right: string): boolean {
  const a = Buffer.from(left);
  const b = Buffer.from(right);
  if (a.length !== b.length) {
    return false;
  }
  return timingSafeEqual(a, b);
}

/** Authorization: Bearer <secret>, comparé en temps constant. */
export function secureCompareBearer(
  authorization: string | null,
  secret: string
): boolean {
  const prefix = "Bearer ";
  if (!authorization?.startsWith(prefix)) {
    return false;
  }
  return secureCompare(authorization.slice(prefix.length), secret);
}
