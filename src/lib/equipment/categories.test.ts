import {
  defaultEquipmentCategories,
  equipmentCategoryIdFromLabel,
  equipmentCategoryLabel,
  partnerMatchForCategory,
  tracksStockDefaultForCategory,
  variantProfileForCategory,
} from "./categories";

describe("equipment categories", () => {
  it("amorce les rayons historiques du catalogue club", () => {
    const categories = defaultEquipmentCategories();
    expect(categories.map((category) => category.id)).toEqual([
      "bois",
      "revetements",
      "raquettes",
      "textile",
      "accessoires",
      "services",
    ]);
    expect(tracksStockDefaultForCategory("services")).toBe(false);
    expect(variantProfileForCategory("bois")).toBe("blade");
    expect(partnerMatchForCategory("revetements")).toBe("revetements");
  });

  it("fabrique un identifiant stable à partir du libellé", () => {
    expect(equipmentCategoryIdFromLabel("Balles et filets")).toBe(
      "balles-et-filets"
    );
  });

  it("préfère le libellé administré au nom technique", () => {
    expect(
      equipmentCategoryLabel("balles", [{ id: "balles", label: "Balles" }])
    ).toBe("Balles");
    expect(equipmentCategoryLabel("bois")).toBe("Bois");
  });
});
