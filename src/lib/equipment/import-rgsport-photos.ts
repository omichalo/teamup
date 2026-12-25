import type { Firestore } from "firebase-admin/firestore";
import {
  fetchRgSportProductHint,
  loadRgSportIndex,
} from "./rgsport-lookup";
import { matchRgSportCatalogProduct } from "./rgsport-match";
import { downloadRgSportImage } from "./rgsport-image";
import { uploadEquipmentProductImage } from "./product-image";
import {
  listEquipmentProducts,
  upsertEquipmentProduct,
} from "./store-products";
import { rgSportPartnerLink } from "./partners";
import { stripHandleFromProductName } from "./variants";
import type { EquipmentProduct } from "./types";

export type RgSportPhotoImportResult = {
  imported: number;
  skipped: number;
  failed: number;
  processedIds: string[];
  remaining: number;
};

function needsEnrichment(product: EquipmentProduct): boolean {
  if (!product.tracksStock) return false;
  if (product.partner && product.partner.id !== "rgsport") return false;
  if (!product.imagePath) return true;
  if (product.imagePaths.length === 0) return true;
  if (!product.partner?.sku) return true;
  return false;
}

async function importOne(
  db: Firestore,
  product: EquipmentProduct,
  actorUid: string,
  index: Awaited<ReturnType<typeof loadRgSportIndex>>
): Promise<"imported" | "skipped" | "failed"> {
  try {
    const productRef =
      product.partner?.id === "rgsport" ? product.partner.productRef : null;
    const match = productRef
      ? index.find((entry) => entry.id === productRef) ??
        matchRgSportCatalogProduct(index, product)
      : matchRgSportCatalogProduct(index, {
          name: stripHandleFromProductName(product.name),
          category: product.category,
          tracksStock: product.tracksStock,
        });
    if (!match) return "skipped";
    const hint = await fetchRgSportProductHint(db, match.id);
    const urls =
      hint?.imageUrls?.length
        ? hint.imageUrls
        : hint?.imageUrl
          ? [hint.imageUrl]
          : [];
    if (!hint || urls.length === 0) return "skipped";

    const paths = [...(product.imagePaths.length > 0 ? product.imagePaths : [])];
    if (product.imagePath && paths.length === 0) {
      paths.push(product.imagePath);
    }
    const start = paths.length === 0 ? 0 : 1;
    for (const imageUrl of urls.slice(start)) {
      const buffer = await downloadRgSportImage(imageUrl);
      const uploaded = await uploadEquipmentProductImage({
        productId: product.id,
        uid: actorUid,
        buffer,
      });
      paths.push(uploaded.storagePath);
    }
    if (paths.length === 0) return "skipped";

    await upsertEquipmentProduct(db, {
      ...product,
      name: stripHandleFromProductName(product.name),
      description: product.description || hint.description,
      imagePath: paths[0] ?? null,
      imagePaths: paths,
      publicPriceCents:
        product.publicPriceCents ??
        product.partner?.publicPriceCents ??
        hint.publicPriceCents,
      partner: rgSportPartnerLink({
        productRef: product.partner?.productRef ?? hint.id,
        sku: hint.sku ?? product.partner?.sku ?? null,
        url: product.partner?.url ?? hint.url,
        publicPriceCents:
          product.partner?.publicPriceCents ?? hint.publicPriceCents,
      }),
    });
    return "imported";
  } catch (error) {
    console.error("[equipment] rgsport photo", product.id, error);
    return "failed";
  }
}

export async function importRgSportPhotos(
  db: Firestore,
  actorUid: string,
  options?: {
    productIds?: string[];
    excludeIds?: string[];
    limit?: number;
  }
): Promise<RgSportPhotoImportResult> {
  const limit = Math.min(Math.max(options?.limit ?? 4, 1), 6);
  const exclude = new Set(options?.excludeIds ?? []);
  const wanted = options?.productIds ? new Set(options.productIds) : null;
  const products = await listEquipmentProducts(db, { includeInactive: true });
  const pending = products.filter((product) => {
    if (!needsEnrichment(product) || exclude.has(product.id)) return false;
    if (wanted && !wanted.has(product.id)) return false;
    return true;
  });
  const batch = pending.slice(0, limit);
  let imported = 0;
  let skipped = 0;
  let failed = 0;
  const processedIds: string[] = [];
  const index = batch.length > 0 ? await loadRgSportIndex(db) : [];

  for (const product of batch) {
    const status = await importOne(db, product, actorUid, index);
    processedIds.push(product.id);
    if (status === "imported") imported += 1;
    else if (status === "skipped") skipped += 1;
    else failed += 1;
  }

  return {
    imported,
    skipped,
    failed,
    processedIds,
    remaining: Math.max(pending.length - batch.length, 0),
  };
}
