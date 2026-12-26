import { act, renderHook } from "@testing-library/react";
import { equipmentCartStorageKey } from "@/lib/equipment/cart-storage";
import { useEquipmentCart } from "./use-equipment-cart";

describe("useEquipmentCart", () => {
  afterEach(() => {
    jest.restoreAllMocks();
    window.localStorage.clear();
  });

  it("synchronise les composants, même lorsque la persistance échoue", () => {
    const item = { productId: "buzzer", variantId: "default", quantity: 1 };
    window.localStorage.setItem(equipmentCartStorageKey(), JSON.stringify([item]));
    const header = renderHook(() => useEquipmentCart());
    const drawer = renderHook(() => useEquipmentCart());

    expect(header.result.current.ready).toBe(true);
    expect(header.result.current.count).toBe(1);
    act(() => drawer.result.current.addItem(item));
    expect(header.result.current.count).toBe(2);
    expect(JSON.parse(window.localStorage.getItem(equipmentCartStorageKey())!)).toEqual([
      { ...item, quantity: 2 },
    ]);

    // Une modification dans un autre onglet se répercute normalement.
    act(() => {
      window.localStorage.setItem(equipmentCartStorageKey(), JSON.stringify([item]));
      window.dispatchEvent(new StorageEvent("storage", { key: equipmentCartStorageKey() }));
    });
    expect(drawer.result.current.count).toBe(1);

    const write = jest.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new DOMException("Full storage", "QuotaExceededError");
    });
    act(() => drawer.result.current.addItem(item));
    act(() => header.result.current.addItem({ ...item, variantId: "other" }));
    expect(header.result.current.count).toBe(3);
    expect(drawer.result.current.items).toEqual([
      { ...item, quantity: 2 },
      { ...item, variantId: "other" },
    ]);

    drawer.unmount();
    const checkout = renderHook(() => useEquipmentCart());
    expect(checkout.result.current.count).toBe(3);
    write.mockRestore();
    act(() => checkout.result.current.setQuantity(item.productId, item.variantId, 0));
    expect(header.result.current.count).toBe(1);
    act(() => window.dispatchEvent(new StorageEvent("storage")));
    expect(checkout.result.current.items).toEqual([{ ...item, variantId: "other" }]);
    act(() => checkout.result.current.clear());
    expect(header.result.current.count).toBe(0);
    expect(checkout.result.current.items).toEqual([]);
  });
});
