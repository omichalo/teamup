/**
 * Adresse IP client pour le rate limiting derrière Cloud Run / App Hosting.
 *
 * Cloud Run ajoute l'IP réellement vue en fin de X-Forwarded-For.
 * La première valeur est posée par le client et ne doit pas servir de quota.
 * Ce n'est pas une identité forte hors de ce proxy.
 */
export function getClientIp(req: Request): string {
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) {
    const parts = forwarded
      .split(",")
      .map((part) => part.trim())
      .filter((part) => part.length > 0);
    const last = parts[parts.length - 1];
    if (last) return last;
  }
  const realIp = req.headers.get("x-real-ip");
  if (realIp?.trim()) return realIp.trim();
  return "unknown";
}
