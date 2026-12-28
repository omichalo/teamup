import {
  EQUIPMENT_INVOICE_START_2026,
  formatEquipmentInvoiceNumber,
} from "./invoice-number";

describe("equipment invoice number", () => {
  it("continues the Excel sequence", () => {
    expect(formatEquipmentInvoiceNumber(2026, EQUIPMENT_INVOICE_START_2026 + 1)).toBe(
      "2026-MAT0276"
    );
  });
});
