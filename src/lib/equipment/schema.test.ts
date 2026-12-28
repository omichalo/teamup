import {
  equipmentCategoryWriteSchema,
  equipmentStockWriteSchema,
} from "./schema";

describe("equipment write schemas", () => {
  it("accepte une entrée de stock indépendante", () => {
    const parsed = equipmentStockWriteSchema.safeParse({
      mode: "inbound",
      productId: "gtt-45",
      variantId: "1-8__noir",
      quantity: 2,
      reason: "Entrée hors commande fournisseur",
    });
    expect(parsed.success).toBe(true);
  });

  it("garde l’inventaire comme quantité comptée", () => {
    const parsed = equipmentStockWriteSchema.safeParse({
      productId: "gtt-45",
      variantId: "1-8__noir",
      available: 4,
    });
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data).toMatchObject({ available: 4, reason: "Inventaire" });
    }
  });

  it("refuse une entrée sans motif", () => {
    const parsed = equipmentStockWriteSchema.safeParse({
      mode: "inbound",
      productId: "gtt-45",
      variantId: "default",
      quantity: 1,
      reason: "",
    });
    expect(parsed.success).toBe(false);
  });

  it("accepte un rayon administré", () => {
    const parsed = equipmentCategoryWriteSchema.safeParse({
      label: "Balles et filets",
      variantProfile: "simple",
      tracksStockDefault: true,
      partnerMatch: null,
    });
    expect(parsed.success).toBe(true);
  });
});
