import { formatEquipmentDocumentNumber } from "./document-numbers";
import {
  EQUIPMENT_INVOICE_START_2026,
  formatEquipmentInvoiceNumber,
} from "./invoice-number";

describe("equipment accounting document numbers", () => {
  it("continues the Excel invoice sequence", () => {
    expect(
      formatEquipmentInvoiceNumber(2026, EQUIPMENT_INVOICE_START_2026 + 1)
    ).toBe("2026-MAT0276");
  });

  it("keeps receipts and credit notes on distinct yearly series", () => {
    expect(formatEquipmentDocumentNumber(2026, "RMT", 1)).toBe("2026-RMT0001");
    expect(formatEquipmentDocumentNumber(2026, "AVM", 1)).toBe("2026-AVM0001");
  });
});
