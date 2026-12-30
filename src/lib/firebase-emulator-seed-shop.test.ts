import {
  EMULATOR_SEED_SHOP_PRODUCT_ID,
  EMULATOR_SEED_SHOP_PRODUCT_NAME,
  seedFirebaseEmulatorShop,
} from "@/lib/firebase-emulator-seed-shop";
import type { EmulatorSeedDb } from "@/lib/firebase-emulator-seed";

function createMemoryDb(): EmulatorSeedDb & {
  docs: Map<string, Record<string, unknown>>;
} {
  const docs = new Map<string, Record<string, unknown>>();
  return {
    docs,
    collection(name: string) {
      return {
        doc(id: string) {
          return {
            async set(data: Record<string, unknown>) {
              docs.set(`${name}/${id}`, data);
            },
          };
        },
      };
    },
  };
}

describe("firebase-emulator-seed-shop", () => {
  it("ouvre la boutique émulateur avec un article synthétique", async () => {
    const db = createMemoryDb();
    await seedFirebaseEmulatorShop({
      db,
      nowIso: "2026-12-30T00:00:00.000Z",
    });

    expect(db.docs.get("featureFlags/equipmentShop")).toMatchObject({
      mode: "open",
      seededBy: "emulator-seed",
    });
    expect(
      db.docs.get(`equipmentProducts/${EMULATOR_SEED_SHOP_PRODUCT_ID}`)
    ).toMatchObject({
      name: EMULATOR_SEED_SHOP_PRODUCT_NAME,
      priceCents: 250,
      active: true,
      seededBy: "emulator-seed",
    });
    expect(
      db.docs.get(`equipmentStock/${EMULATOR_SEED_SHOP_PRODUCT_ID}__default`)
    ).toMatchObject({
      available: 8,
      reserved: 0,
    });
  });
});
