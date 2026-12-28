import { computeOrderLines, orderTotalCents } from "./cart";
import type { EquipmentProduct } from "./types";

const product: EquipmentProduct = {
  id: "gtt-45",
  name: "GTT 45",
  category: "revetements",
  description: "",
  priceCents: 3036,
  publicPriceCents: null,
  variants: [
    {
      id: "1-8__noir",
      thickness: "1.8",
      color: "Noir",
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
  createdAt: "",
  updatedAt: "",
};

describe("equipment cart", () => {
  it("reserves available stock and marks the rest to order", () => {
    const lines = computeOrderLines({
      products: [product],
      items: [{ productId: "gtt-45", variantId: "1-8__noir", quantity: 3 }],
      sellableBySku: { "gtt-45__1-8__noir": 2 },
    });
    expect(lines[0]?.reservedQty).toBe(2);
    expect(lines[0]?.toOrderQty).toBe(1);
    expect(orderTotalCents(lines)).toBe(9108);
  });

  it("does not reserve or reorder an untracked club offer", () => {
    const lines = computeOrderLines({
      products: [{ ...product, id: "collage-1-plaque", tracksStock: false }],
      items: [
        { productId: "collage-1-plaque", variantId: "1-8__noir", quantity: 1 },
      ],
      sellableBySku: {},
    });
    expect(lines[0]?.reservedQty).toBe(0);
    expect(lines[0]?.toOrderQty).toBe(0);
  });
});
