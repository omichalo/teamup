import {
  equipmentProductDeleteBlock,
  equipmentVariantRemovalBlock,
} from "./product-guards";

describe("equipment product delete", () => {
  it("blocks a product still in an open order", () => {
    expect(
      equipmentProductDeleteBlock({
        productId: "agressor",
        orders: [
          {
            status: "preparing",
            lines: [{ productId: "agressor" }],
          },
        ],
        supplierOrders: [],
        stock: [],
      })
    ).toMatch(/commande en cours/);
  });

  it("allows a product only present on a delivered order", () => {
    expect(
      equipmentProductDeleteBlock({
        productId: "agressor",
        orders: [
          {
            status: "delivered",
            lines: [{ productId: "agressor" }],
          },
        ],
        supplierOrders: [],
        stock: [{ productId: "agressor", reserved: 0 }],
      })
    ).toBeNull();
  });

  it("blocks removing a variant that still has stock", () => {
    expect(
      equipmentVariantRemovalBlock({
        productId: "agressor",
        previous: [
          {
            id: "1-8__noir",
            thickness: "1.8",
            color: "Noir",
            size: null,
            handle: null,
          },
          {
            id: "2-0__noir",
            thickness: "2.0",
            color: "Noir",
            size: null,
            handle: null,
          },
        ],
        next: [
          {
            id: "2-0__noir",
            thickness: "2.0",
            color: "Noir",
            size: null,
            handle: null,
          },
        ],
        stock: [
          {
            productId: "agressor",
            variantId: "1-8__noir",
            available: 2,
            reserved: 0,
          },
        ],
      })
    ).toMatch(/stock/);
  });
});
