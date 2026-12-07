/**
 * Adresse IP client pour le rate limiting derrière Cloud Run / App Hosting.
 *
 * L'infrastructure ajoute l'IP réelle en fin de `X-Forwarded-For`. La première
 * valeur est celle envoyée par le client et peut être forgée pour contourner
 * une limite. On retient donc le dernier relais, borné en longueur.
 * Ce n'est pas une identité forte (partage d'IP, plusieurs proxys).
 */
export function getClientIp(req: Request): string {
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) {
    const parts = forwarded
      .split(",")
      .map((part) => part.trim())
      .filter((part) => part.length > 0 && part.length <= 128);
    const last = parts[parts.length - 1];
    if (last) return last;
  }
  const realIp = req.headers.get("x-real-ip")?.trim();
  if (realIp && realIp.length <= 128) return realIp;
  return "unknown";
}
