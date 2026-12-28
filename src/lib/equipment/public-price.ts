import type { EquipmentPartnerLink } from "./partners";

type PublicPriceSource = {
  publicPriceCents?: number | null;
  partner?: EquipmentPartnerLink | null;
};

/** Prix public affiché : champ catalogue, sinon tarif RG Sport déjà connu. */
export function resolveEquipmentPublicPriceCents(
  product: PublicPriceSource
): number | null {
  if (typeof product.publicPriceCents === "number") {
    return product.publicPriceCents;
  }
  if (product.publicPriceCents === null) return null;
  return product.partner?.publicPriceCents ?? null;
}

/**
 * Prix public à barrer en boutique.
 * Masqué s’il manque, ou s’il n’est pas strictement supérieur au tarif club.
 */
export function strikethroughPublicPriceCents(
  clubPriceCents: number | null,
  publicPriceCents: number | null
): number | null {
  if (clubPriceCents == null || publicPriceCents == null) return null;
  if (publicPriceCents <= clubPriceCents) return null;
  return publicPriceCents;
}

/** Économie club unitaire, en centimes, ou `null` s’il n’y a rien à afficher. */
export function clubSavingsCents(
  clubPriceCents: number | null,
  publicPriceCents: number | null
): number | null {
  const struck = strikethroughPublicPriceCents(
    clubPriceCents,
    publicPriceCents
  );
  if (struck == null || clubPriceCents == null) return null;
  return struck - clubPriceCents;
}

export function serializeEquipmentPublicPriceCents(
  stored: unknown,
  partner: EquipmentPartnerLink | null
): number | null {
  if (typeof stored === "number" && Number.isFinite(stored)) return stored;
  if (stored === null) return null;
  return partner?.publicPriceCents ?? null;
}
