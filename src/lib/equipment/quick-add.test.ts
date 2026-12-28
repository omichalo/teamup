import {
  shopCartQuantityForProduct,
  shopCartQuantityLabel,
  shopQuickAddVariantId,
} from "./quick-add";
import type { EquipmentPublicProduct } from "./types";

const product = {
  priceCents: 4496,
  variants: [{ id: "default" }],
} as EquipmentPublicProduct;

describe("shopQuickAddVariantId", () => {
  it("ajoute directement un article sans choix", () => {
    expect(shopQuickAddVariantId(product)).toBe("default");
  });

  it("renvoie vers la fiche dès qu’il y a plusieurs variantes", () => {
    expect(
      shopQuickAddVariantId({
        ...product,
        variants: [{ id: "noir" }, { id: "rouge" }],
      } as EquipmentPublicProduct)
    ).toBeNull();
  });
});

describe("shopCartQuantityForProduct", () => {
  it("additionne les variantes d’un même article", () => {
    expect(
      shopCartQuantityForProduct(
        [
          { productId: "nuzn-48", quantity: 1 },
          { productId: "easy-kids", quantity: 2 },
          { productId: "nuzn-48", quantity: 3 },
        ],
        "nuzn-48"
      )
    ).toBe(4);
  });

  it("ignore les autres articles", () => {
    expect(
      shopCartQuantityForProduct(
        [{ productId: "easy-kids", quantity: 2 }],
        "nuzn-48"
      )
    ).toBe(0);
  });
});

describe("shopCartQuantityLabel", () => {
  it("affiche la quantité déjà au panier", () => {
    expect(shopCartQuantityLabel(2)).toBe("2 au panier");
  });
});
