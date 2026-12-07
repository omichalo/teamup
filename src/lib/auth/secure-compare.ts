import { createHash, timingSafeEqual } from "node:crypto";

/**
 * Compare deux chaînes sans court-circuit sur le contenu.
 * Les empreintes SHA-256 ont une longueur fixe, ce qui évite l'exception
 * de `timingSafeEqual` quand les secrets n'ont pas la même taille.
 */
export function secureEqualString(left: string, right: string): boolean {
  const leftDigest = createHash("sha256").update(left, "utf8").digest();
  const rightDigest = createHash("sha256").update(right, "utf8").digest();
  return timingSafeEqual(leftDigest, rightDigest);
}
