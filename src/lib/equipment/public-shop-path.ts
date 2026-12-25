const EQUIPMENT_SHOP_RESERVED_SEGMENTS = new Set([
  "panier",
  "commandes",
  "gestion",
  "commande",
]);

/** Vitrine, fiche et panier matériel : consultation sans session. */
export function isPublicEquipmentShopPath(pathname: string): boolean {
  if (pathname === "/club/materiel" || pathname === "/club/materiel/") {
    return true;
  }
  if (pathname === "/club/materiel/panier") {
    return true;
  }
  const match = pathname.match(/^\/club\/materiel\/([^/]+)$/);
  const segment = match?.[1];
  if (!segment) return false;
  return !EQUIPMENT_SHOP_RESERVED_SEGMENTS.has(segment);
}
