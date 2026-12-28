import {
  equipmentStockChipLabel,
  summarizeEquipmentStock,
} from "./availability";

describe("summarizeEquipmentStock", () => {
  it("marks a partner or club article as in stock from quantities only", () => {
    expect(
      summarizeEquipmentStock({
        tracksStock: true,
        variants: [{ id: "m" }],
        stockByVariant: { m: 4 },
      })
    ).toEqual({ kind: "in_stock", quantity: 4 });
    expect(
      equipmentStockChipLabel({ kind: "in_stock", quantity: 4 })
    ).toBe("En stock · 4");
  });

  it("marks a product without stock as to order, partner or not", () => {
    expect(
      summarizeEquipmentStock({
        tracksStock: true,
        variants: [{ id: "noir" }, { id: "rouge" }],
        stockByVariant: {},
      })
    ).toEqual({ kind: "to_order", quantity: 0 });
    expect(equipmentStockChipLabel({ kind: "to_order", quantity: 0 })).toBe(
      "À commander"
    );
  });

  it("flags partial stock when only some variants are at the club", () => {
    expect(
      summarizeEquipmentStock({
        tracksStock: true,
        variants: [{ id: "concave" }, { id: "droit" }, { id: "anatomique" }],
        stockByVariant: { concave: 2, droit: 0 },
      })
    ).toEqual({ kind: "partial", quantity: 2 });
  });

  it("does not treat untracked club offers as stock or supplier orders", () => {
    expect(
      summarizeEquipmentStock({
        tracksStock: false,
        variants: [{ id: "default" }],
        stockByVariant: {},
      })
    ).toEqual({ kind: "service", quantity: 0 });
    expect(equipmentStockChipLabel({ kind: "service", quantity: 0 })).toBeNull();
  });
});
