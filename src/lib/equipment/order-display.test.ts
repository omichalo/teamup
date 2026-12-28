import {
  equipmentOrderSummary,
  formatEquipmentOrderDate,
} from "./order-display";

describe("equipmentOrderSummary", () => {
  it("résume le premier article et le reste de la commande", () => {
    expect(
      equipmentOrderSummary({
        lines: [
          { quantity: 2, name: "GTT 45" },
          { quantity: 1, name: "Nuzn 48" },
        ],
      })
    ).toBe("2 × GTT 45 · +1 article");
  });

  it("gère une commande sans ligne", () => {
    expect(equipmentOrderSummary({ lines: [] })).toBe("Aucun article");
  });
});

describe("formatEquipmentOrderDate", () => {
  it("formate une date ISO en français", () => {
    expect(formatEquipmentOrderDate("2026-12-23T10:00:00.000Z")).toContain(
      "2026"
    );
  });

  it("renvoie une chaîne vide si la date est invalide", () => {
    expect(formatEquipmentOrderDate("pas-une-date")).toBe("");
  });
});
