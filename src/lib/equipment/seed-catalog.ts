import type { Firestore } from "firebase-admin/firestore";
import {
  EQUIPMENT_SEED_PRODUCTS,
  EQUIPMENT_SEED_STOCK,
  type EquipmentSeedStock,
} from "./catalog-seed";
import { ensureDefaultEquipmentCategories } from "./store-categories";
import { getEquipmentProduct, upsertEquipmentProduct } from "./store-products";
import { setStockAvailable } from "./store-stock";
import type { EquipmentProduct, EquipmentVariant } from "./types";
import { defaultTracksStock } from "./product-kind";
import {
  defaultVariantsForCategory,
  ensureVariant,
  formatVariantLabel,
} from "./variants";

function seedVariantsForStock(
  product: EquipmentProduct,
  stock: EquipmentSeedStock
): EquipmentVariant {
  if (product.category === "bois" && stock.thickness) {
    const ensured = ensureVariant(product.variants, {
      handle: stock.thickness,
    });
    product.variants = ensured.variants;
    return ensured.variant;
  }
  if (product.category === "revetements") {
    const ensured = ensureVariant(product.variants, {
      thickness: stock.thickness,
      color: stock.color,
    });
    product.variants = ensured.variants;
    return ensured.variant;
  }
  const fallback = product.variants[0];
  if (!fallback) {
    throw new Error(`Aucune variante pour ${product.id}`);
  }
  return fallback;
}

export async function seedEquipmentCatalog(
  db: Firestore,
  actorUid: string
): Promise<{ products: number; stockLines: number }> {
  await ensureDefaultEquipmentCategories(db);
  let products = 0;
  const saved = new Map<string, EquipmentProduct>();

  for (const seed of EQUIPMENT_SEED_PRODUCTS) {
    const existing = await getEquipmentProduct(db, seed.id);
    const product = await upsertEquipmentProduct(db, {
      id: seed.id,
      name: seed.name,
      category: seed.category,
      description: existing?.description ?? "",
      priceCents: seed.priceCents,
      publicPriceCents:
        existing?.publicPriceCents ??
        existing?.partner?.publicPriceCents ??
        null,
      variants: existing?.variants?.length
        ? existing.variants
        : defaultVariantsForCategory(seed.category),
      imagePath: existing?.imagePath ?? null,
      imagePaths: existing?.imagePaths ?? [],
      partner: existing?.partner ?? null,
      tracksStock: existing?.tracksStock ?? defaultTracksStock(seed.category),
      active: seed.active,
      featured: seed.category === "raquettes" && seed.active,
    });
    saved.set(product.id, product);
    products += 1;
  }

  let stockLines = 0;
  for (const line of EQUIPMENT_SEED_STOCK) {
    const product = saved.get(line.productId);
    if (!product) continue;
    const variant = seedVariantsForStock(product, line);
    await upsertEquipmentProduct(db, {
      ...product,
      variants: product.variants,
    });
    await setStockAvailable(db, {
      productId: product.id,
      variantId: variant.id,
      available: line.available,
      actorUid,
      reason: `Import stock club (${formatVariantLabel(variant)})`,
    });
    stockLines += 1;
  }

  return { products, stockLines };
}
