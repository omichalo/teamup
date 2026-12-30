import type { EmulatorSeedDb } from "@/lib/firebase-emulator-seed";

export const EMULATOR_SEED_SHOP_PRODUCT_ID = "emu-balle-club";
export const EMULATOR_SEED_SHOP_PRODUCT_NAME = "Balle Émulateur";
export const EMULATOR_SEED_SHOP_VARIANT_ID = "default";

export async function seedFirebaseEmulatorShop(params: {
  db: EmulatorSeedDb;
  nowIso?: string;
}): Promise<void> {
  const nowIso = params.nowIso ?? new Date().toISOString();
  const productId = EMULATOR_SEED_SHOP_PRODUCT_ID;
  const variantId = EMULATOR_SEED_SHOP_VARIANT_ID;

  await params.db.collection("featureFlags").doc("equipmentShop").set(
    {
      mode: "open",
      seededBy: "emulator-seed",
      updatedAt: nowIso,
    },
    { merge: true }
  );

  await params.db.collection("equipmentCategories").doc("accessoires").set(
    {
      label: "Accessoires",
      sortOrder: 50,
      variantProfile: "simple",
      tracksStockDefault: true,
      partnerMatch: null,
      archived: false,
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    { merge: true }
  );

  await params.db.collection("equipmentProducts").doc(productId).set(
    {
      name: EMULATOR_SEED_SHOP_PRODUCT_NAME,
      category: "accessoires",
      description: "Article synthétique pour les tests émulateur.",
      priceCents: 250,
      publicPriceCents: 400,
      variants: [
        {
          id: variantId,
          thickness: null,
          color: null,
          size: null,
          handle: null,
        },
      ],
      imagePath: null,
      imagePaths: [],
      partner: null,
      tracksStock: true,
      active: true,
      featured: false,
      seededBy: "emulator-seed",
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    { merge: true }
  );

  await params.db
    .collection("equipmentStock")
    .doc(`${productId}__${variantId}`)
    .set(
      {
        sku: `${productId}__${variantId}`,
        productId,
        variantId,
        available: 8,
        reserved: 0,
        seededBy: "emulator-seed",
        updatedAt: nowIso,
      },
      { merge: true }
    );
}
