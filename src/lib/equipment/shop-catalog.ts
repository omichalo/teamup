import type { Firestore } from "firebase-admin/firestore";
import { equipmentCategoryLabel } from "./categories";
import { listEquipmentCategories } from "./store-categories";
import { listStockByProduct } from "./store-stock";
import type { EquipmentProduct, EquipmentPublicProduct } from "./types";

function shopImageUrl(productId: string, index: number): string {
  return index === 0
    ? `/api/shop/equipment/products/${productId}/image`
    : `/api/shop/equipment/products/${productId}/image?n=${index}`;
}

function shopStockByVariant(
  product: EquipmentProduct,
  stockByVariant: Record<string, number>
): Record<string, number> {
  const masked: Record<string, number> = {};
  for (const variant of product.variants) {
    masked[variant.id] = (stockByVariant[variant.id] ?? 0) > 0 ? 1 : 0;
  }
  return masked;
}

/** Projection boutique : pas d’URL fournisseur, pas de quantité exacte. */
export function toShopProduct(
  product: EquipmentProduct,
  stockByVariant: Record<string, number>,
  categoryLabel: string
): EquipmentPublicProduct {
  const paths =
    product.imagePaths.length > 0
      ? product.imagePaths
      : product.imagePath
        ? [product.imagePath]
        : [];
  const imageUrls = paths.map((_path, index) => shopImageUrl(product.id, index));
  const maskedStock = shopStockByVariant(product, stockByVariant);
  return {
    ...product,
    categoryLabel,
    imagePath: null,
    imagePaths: [],
    imageUrl: imageUrls[0] ?? null,
    imageUrls,
    partner: product.partner
      ? {
          id: product.partner.id,
          productRef: null,
          sku: product.partner.sku,
          url: null,
          publicPriceCents: product.partner.publicPriceCents,
        }
      : null,
    stockByVariant: maskedStock,
    inStock:
      product.tracksStock && Object.values(maskedStock).some((qty) => qty > 0),
  };
}

export async function toShopProducts(
  db: Firestore,
  products: EquipmentProduct[]
): Promise<EquipmentPublicProduct[]> {
  const [stock, categories] = await Promise.all([
    listStockByProduct(db),
    listEquipmentCategories(db, { includeArchived: true }),
  ]);
  return products.map((product) =>
    toShopProduct(
      product,
      stock[product.id] ?? {},
      equipmentCategoryLabel(product.category, categories)
    )
  );
}

export function isShopVisibleProduct(product: EquipmentProduct): boolean {
  return product.active && product.priceCents != null;
}
