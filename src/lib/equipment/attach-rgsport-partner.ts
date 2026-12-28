import type { Firestore } from "firebase-admin/firestore";
import { fetchRgSportProductHint } from "./rgsport-lookup";
import { downloadRgSportImage } from "./rgsport-image";
import { uploadEquipmentProductImage } from "./product-image";
import { rgSportPartnerLink } from "./partners";
import { getEquipmentProduct, upsertEquipmentProduct } from "./store-products";
import { stripHandleFromProductName } from "./variants";
import type { EquipmentProduct } from "./types";

export async function attachRgSportPartner(params: {
  db: Firestore;
  productId: string;
  productRef: string;
  actorUid: string;
}): Promise<EquipmentProduct> {
  const product = await getEquipmentProduct(params.db, params.productId);
  if (!product) {
    throw new Error("Article introuvable");
  }
  if (!product.tracksStock) {
    throw new Error("Une prestation club ne se rattache pas à une fiche RG Sport");
  }
  const hint = await fetchRgSportProductHint(params.db, params.productRef);
  if (!hint) {
    throw new Error("Fiche RG Sport introuvable");
  }
  const urls =
    hint.imageUrls.length > 0
      ? hint.imageUrls
      : hint.imageUrl
        ? [hint.imageUrl]
        : [];
  const paths: string[] = [];
  for (const imageUrl of urls) {
    const buffer = await downloadRgSportImage(imageUrl);
    const uploaded = await uploadEquipmentProductImage({
      productId: product.id,
      uid: params.actorUid,
      buffer,
    });
    paths.push(uploaded.storagePath);
  }
  if (paths.length === 0) {
    throw new Error("Aucune photo RG Sport récupérable");
  }
  return upsertEquipmentProduct(params.db, {
    ...product,
    name: stripHandleFromProductName(product.name),
    description: hint.description || product.description,
    imagePath: paths[0] ?? null,
    imagePaths: paths,
    publicPriceCents: product.publicPriceCents ?? hint.publicPriceCents,
    partner: rgSportPartnerLink({
      productRef: hint.id,
      sku: hint.sku,
      url: hint.url,
      publicPriceCents: hint.publicPriceCents,
    }),
  });
}
