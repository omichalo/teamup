import {
  applyReceivedQuantities,
  buildSupplierOrderMail,
  receivedLinesForStock,
} from "./supplier-lot";
import type { EquipmentSupplierLine } from "./types";

const line: EquipmentSupplierLine = {
  productId: "gtt-45",
  variantId: "1-8__noir",
  name: "GTT 45",
  variantLabel: "1.8 · Noir",
  quantity: 3,
  partnerSku: "GTT45-18-N",
  receivedQty: null,
};

describe("supplier lot helpers", () => {
  it("builds a copyable RG Sport mail with grouped references", () => {
    expect(
      buildSupplierOrderMail({
        partnerName: "RG Sport",
        partnerOrderNumber: "RG-1842",
        orderedAt: "2026-12-24",
        lines: [line],
      })
    ).toContain("Voici la commande RG-1842 pour RG Sport.");
    expect(
      buildSupplierOrderMail({
        partnerName: "RG Sport",
        partnerOrderNumber: null,
        orderedAt: null,
        lines: [line],
      })
    ).toContain("- 3 × GTT 45 · 1.8 · Noir · Réf. GTT45-18-N");
  });

  it("keeps only received quantities for stock and dispatch", () => {
    const next = applyReceivedQuantities([line], [
      { productId: "gtt-45", variantId: "1-8__noir", receivedQty: 2 },
    ]);
    expect(next[0]?.receivedQty).toBe(2);
    expect(receivedLinesForStock(next)).toEqual([
      { productId: "gtt-45", variantId: "1-8__noir", quantity: 2 },
    ]);
  });

  it("rejects a missing or oversized received quantity", () => {
    expect(() => applyReceivedQuantities([line], [])).toThrow(
      "Indique la quantité reçue pour chaque article."
    );
    expect(() =>
      applyReceivedQuantities(
        [line],
        [{ productId: "gtt-45", variantId: "1-8__noir", receivedQty: 4 }]
      )
    ).toThrow("Quantité reçue invalide.");
  });
});
