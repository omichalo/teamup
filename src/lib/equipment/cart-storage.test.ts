import {
  EQUIPMENT_CART_STORAGE_PREFIX,
  equipmentCartStorageKey,
  createShopCartPersistence,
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

describe("equipment cart persistence fallback", () => {
  const item = { productId: "buzzer", variantId: "default", quantity: 1 };

  beforeEach(() => window.localStorage.clear());
  afterEach(() => jest.restoreAllMocks());

  it("utilise la mémoire lorsque l'accès au stockage est refusé", () => {
    const getStorage = jest.fn(() => {
      throw new DOMException("Storage disabled", "SecurityError");
    });
    const cart = createShopCartPersistence(getStorage);

    expect(cart.read()).toEqual([]);
    cart.write([item]);
    expect(cart.read()).toEqual([item]);
    expect(getStorage).toHaveBeenCalledTimes(1);
    cart.write([]);
    expect(cart.read()).toEqual([]);
  });

  it("conserve le dernier panier en cas d'erreur de lecture ultérieure", () => {
    const cart = createShopCartPersistence(() => window.localStorage);
    cart.write([item]);
    const read = jest.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new DOMException("Storage disabled", "SecurityError");
    });

    expect(cart.read()).toEqual([item]);
    cart.write([{ ...item, quantity: 2 }]);
    read.mockRestore();
    // La version persistée est obsolète et ne doit pas écraser la mémoire.
    expect(cart.read()).toEqual([{ ...item, quantity: 2 }]);
  });

  it("garde les anciens paniers intacts si la migration ne peut pas écrire", () => {
    const storage = window.localStorage;
    const legacyKey = `${EQUIPMENT_CART_STORAGE_PREFIX}self`;
    storage.setItem(equipmentCartStorageKey(), JSON.stringify([item]));
    storage.setItem(legacyKey, JSON.stringify([{ ...item, quantity: 2 }]));
    const write = jest.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new DOMException("Full storage", "QuotaExceededError");
    });
    const cart = createShopCartPersistence(() => storage);

    expect(cart.read()).toEqual([{ ...item, quantity: 3 }]);
    expect(storage.getItem(legacyKey)).not.toBeNull();
    expect(storage.getItem(equipmentCartStorageKey())).toBe(JSON.stringify([item]));
    cart.write([{ ...item, quantity: 4 }]);
    write.mockRestore();
    expect(cart.read()).toEqual([{ ...item, quantity: 4 }]);
    expect(createShopCartPersistence(() => storage).read()).toEqual([
      { ...item, quantity: 3 },
    ]);
    expect(storage.getItem(legacyKey)).toBeNull();
  });

  it("continue de relire le stockage partagé lorsqu'il fonctionne", () => {
    const cart = createShopCartPersistence(() => window.localStorage);
    expect(cart.read()).toEqual([]);
    cart.write([item]);
    expect(createShopCartPersistence(() => window.localStorage).read()).toEqual([item]);
    window.localStorage.setItem(equipmentCartStorageKey(), JSON.stringify([]));
    expect(cart.read()).toEqual([]);
  });
});
