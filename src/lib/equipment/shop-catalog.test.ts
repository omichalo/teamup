import { isShopVisibleProduct, toShopProduct } from "./shop-catalog";
import type { EquipmentProduct } from "./types";

const product: EquipmentProduct = {
  id: "nuzn-48",
  name: "Nuzn 48",
  category: "revetements",
  description: "",
  priceCents: 4496,
  publicPriceCents: 5995,
  variants: [
    {
      id: "1-8__noir",
      thickness: "1.8",
      color: "Noir",
      size: null,
      handle: null,
    },
    {
      id: "1-8__rouge",
      thickness: "1.8",
      color: "Rouge",
      size: null,
      handle: null,
    },
  ],
  imagePath: "equipment-products/nuzn-48/a.jpg",
  imagePaths: ["equipment-products/nuzn-48/a.jpg"],
  partner: {
    id: "rgsport",
    productRef: "18052",
    sku: "REV0032",
    url: "https://www.rgsport-boutique.com/produit/18052",
    publicPriceCents: 5995,
  },
  tracksStock: true,
  active: true,
  featured: false,
  createdAt: "",
  updatedAt: "",
};

describe("toShopProduct", () => {
  it("masque les quantités, l’URL fournisseur et le chemin Storage", () => {
    const shop = toShopProduct(
      product,
      { "1-8__noir": 4, "1-8__rouge": 0 },
      "Revêtements"
    );
    expect(shop.stockByVariant).toEqual({ "1-8__noir": 1, "1-8__rouge": 0 });
    expect(shop.inStock).toBe(true);
    expect(shop.partner).toEqual({
      id: "rgsport",
      productRef: null,
      sku: "REV0032",
      url: null,
      publicPriceCents: 5995,
    });
    expect(shop.imagePath).toBeNull();
    expect(shop.imagePaths).toEqual([]);
    expect(shop.imageUrl).toBe("/api/shop/equipment/products/nuzn-48/image");
    expect(shop.featured).toBe(false);
  });

  it("garde la sélection club sur la vitrine", () => {
    const shop = toShopProduct(
      { ...product, featured: true },
      { "1-8__noir": 1, "1-8__rouge": 0 },
      "Revêtements"
    );
    expect(shop.featured).toBe(true);
  });
});

describe("isShopVisibleProduct", () => {
  it("n’affiche que les articles actifs avec un tarif club", () => {
    expect(isShopVisibleProduct(product)).toBe(true);
    expect(isShopVisibleProduct({ ...product, active: false })).toBe(false);
    expect(isShopVisibleProduct({ ...product, priceCents: null })).toBe(false);
  });
});
