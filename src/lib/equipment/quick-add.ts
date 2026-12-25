import type { EquipmentPublicProduct } from "./types";

/** Variante unique : ajout direct. Plusieurs choix : ouvrir la fiche. */
export function shopQuickAddVariantId(
  product: EquipmentPublicProduct
): string | null {
  if (product.priceCents == null) return null;
  if (product.variants.length !== 1) return null;
  return product.variants[0]?.id ?? null;
}

export function shopCartQuantityForProduct(
  items: Array<{ productId: string; quantity: number }>,
  productId: string
): number {
  return items.reduce(
    (sum, item) => (item.productId === productId ? sum + item.quantity : sum),
    0
  );
}

export function shopCartQuantityLabel(quantity: number): string {
  return `${quantity} au panier`;
}
