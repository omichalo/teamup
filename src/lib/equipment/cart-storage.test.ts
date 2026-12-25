import {
  EQUIPMENT_CART_STORAGE_PREFIX,
  equipmentCartStorageKey,
  mergeEquipmentCartItems,
  migrateLegacyEquipmentCarts,
  parseEquipmentCartItems,
} from "./cart-storage";

describe("equipment cart storage", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("fusionne les quantités d’un même article", () => {
    expect(
      mergeEquipmentCartItems(
        [{ productId: "nuzn-48", variantId: "1-9__rouge", quantity: 1 }],
        [
          { productId: "nuzn-48", variantId: "1-9__rouge", quantity: 2 },
          { productId: "gtt-45", variantId: "1-8__noir", quantity: 1 },
        ]
      )
    ).toEqual([
      { productId: "nuzn-48", variantId: "1-9__rouge", quantity: 3 },
      { productId: "gtt-45", variantId: "1-8__noir", quantity: 1 },
    ]);
  });

  it("ignore les lignes invalides", () => {
    expect(
      parseEquipmentCartItems(
        JSON.stringify([
          { productId: "nuzn-48", variantId: "1-9__rouge", quantity: 1 },
          { productId: "nuzn-48", variantId: "1-9__rouge", quantity: 0 },
          { productId: "", variantId: "x", quantity: 1 },
        ])
      )
    ).toEqual([{ productId: "nuzn-48", variantId: "1-9__rouge", quantity: 1 }]);
  });

  it("reprend le panier anonyme et les anciens paniers par adhérent", () => {
    window.localStorage.setItem(
      `${EQUIPMENT_CART_STORAGE_PREFIX}self`,
      JSON.stringify([
        { productId: "nuzn-48", variantId: "1-9__rouge", quantity: 1 },
      ])
    );
    window.localStorage.setItem(
      `${EQUIPMENT_CART_STORAGE_PREFIX}member:reg-1`,
      JSON.stringify([
        { productId: "nuzn-48", variantId: "1-9__rouge", quantity: 2 },
        { productId: "buzzer", variantId: "default", quantity: 1 },
      ])
    );

    expect(migrateLegacyEquipmentCarts(window.localStorage)).toEqual([
      { productId: "nuzn-48", variantId: "1-9__rouge", quantity: 3 },
      { productId: "buzzer", variantId: "default", quantity: 1 },
    ]);
    expect(
      window.localStorage.getItem(`${EQUIPMENT_CART_STORAGE_PREFIX}self`)
    ).toBeNull();
    expect(
      window.localStorage.getItem(`${EQUIPMENT_CART_STORAGE_PREFIX}member:reg-1`)
    ).toBeNull();
    expect(
      parseEquipmentCartItems(
        window.localStorage.getItem(equipmentCartStorageKey())
      )
    ).toHaveLength(2);
  });
});
