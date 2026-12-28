import {
  defaultVariantsForCategory,
  ensureVariant,
  formatVariantLabel,
  normalizeEquipmentThickness,
  stockSku,
  stripHandleFromProductName,
  variantId,
} from "./variants";

describe("equipment variants", () => {
  it("builds rubber combinations", () => {
    const variants = defaultVariantsForCategory("revetements");
    expect(variants).toHaveLength(6);
    expect(variants[0]?.thickness).toBe("1.8");
  });

  it("keeps the handle out of the product name", () => {
    expect(stripHandleFromProductName("Bois Achanta Cl off concave")).toBe(
      "Bois Achanta Cl off"
    );
  });

  it("formats a readable label", () => {
    expect(
      formatVariantLabel({
        id: "x",
        thickness: "2.0",
        color: "Rouge",
        size: null,
        handle: null,
      })
    ).toBe("2.0 · Rouge");
  });

  it("maps Excel thickness 2 to 2.0", () => {
    expect(normalizeEquipmentThickness("2")).toBe("2.0");
    const ensured = ensureVariant(defaultVariantsForCategory("revetements"), {
      thickness: "2",
      color: "Noir",
    });
    expect(ensured.variant.id).toBe("2-0__noir");
    expect(ensured.variants).toHaveLength(6);
  });

  it("builds a stable sku", () => {
    expect(stockSku("gtt-45", variantId({
      thickness: "1.8",
      color: "Noir",
      size: null,
      handle: null,
    }))).toBe("gtt-45__1-8__noir");
  });
});
