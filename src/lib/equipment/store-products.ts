import { FieldValue, type Firestore } from "firebase-admin/firestore";
import { equipmentCategoryLabel } from "./categories";
import { EQUIPMENT_PRODUCTS_COLLECTION } from "./collections";
import { serializeProduct } from "./serialize";
import { listEquipmentCategories } from "./store-categories";
import type { EquipmentProduct, EquipmentPublicProduct } from "./types";
import { listStockByProduct } from "./store-stock";

export async function listEquipmentProducts(
  db: Firestore,
  options?: { includeInactive?: boolean }
): Promise<EquipmentProduct[]> {
  const snap = await db.collection(EQUIPMENT_PRODUCTS_COLLECTION).get();
  const products = snap.docs.map((doc) => serializeProduct(doc.id, doc.data()));
  const filtered = options?.includeInactive
    ? products
    : products.filter((product) => product.active && product.priceCents != null);
  return filtered.sort((a, b) => a.name.localeCompare(b.name, "fr"));
}

export async function getEquipmentProduct(
  db: Firestore,
  productId: string
): Promise<EquipmentProduct | null> {
  const snap = await db
    .collection(EQUIPMENT_PRODUCTS_COLLECTION)
    .doc(productId)
    .get();
  if (!snap.exists) return null;
  return serializeProduct(snap.id, snap.data() ?? {});
}

export async function upsertEquipmentProduct(
  db: Firestore,
  product: Omit<EquipmentProduct, "createdAt" | "updatedAt"> & {
    createdAt?: string;
  }
): Promise<EquipmentProduct> {
  const ref = db.collection(EQUIPMENT_PRODUCTS_COLLECTION).doc(product.id);
  const existing = await ref.get();
  const now = new Date().toISOString();
  await ref.set(
    {
      name: product.name,
      category: product.category,
      description: product.description,
      priceCents: product.priceCents,
      publicPriceCents: product.publicPriceCents,
      variants: product.variants,
      imagePath: product.imagePath,
      imagePaths: product.imagePaths,
      partner: product.tracksStock ? product.partner : null,
      tracksStock: product.tracksStock,
      supplierUrl: FieldValue.delete(),
      supplierRef: FieldValue.delete(),
      supplierSku: FieldValue.delete(),
      active: product.active,
      featured: product.featured,
      createdAt: existing.exists
        ? (existing.data()?.createdAt ?? now)
        : now,
      updatedAt: now,
      updatedAtServer: FieldValue.serverTimestamp(),
    },
    { merge: true }
  );
  const saved = await getEquipmentProduct(db, product.id);
  if (!saved) {
    throw new Error("Produit introuvable après enregistrement");
  }
  return saved;
}

export async function toPublicProducts(
  db: Firestore,
  products: EquipmentProduct[]
): Promise<EquipmentPublicProduct[]> {
  const [stock, categories] = await Promise.all([
    listStockByProduct(db),
    listEquipmentCategories(db, { includeArchived: true }),
  ]);
  return products.map((product) => {
    const stockByVariant = stock[product.id] ?? {};
    const inStock =
      product.tracksStock &&
      Object.values(stockByVariant).some((qty) => qty > 0);
    const paths =
      product.imagePaths.length > 0
        ? product.imagePaths
        : product.imagePath
          ? [product.imagePath]
          : [];
    const imageUrls = paths.map((_path, index) =>
      index === 0
        ? `/api/club/equipment/products/${product.id}/image`
        : `/api/club/equipment/products/${product.id}/image?n=${index}`
    );
    return {
      ...product,
      categoryLabel: equipmentCategoryLabel(product.category, categories),
      imagePath: paths[0] ?? null,
      imagePaths: paths,
      imageUrl: imageUrls[0] ?? null,
      imageUrls,
      stockByVariant,
      inStock,
    };
  });
}
