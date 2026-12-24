import {
  EQUIPMENT_INVOICE_START_2026,
  formatEquipmentDocumentNumber,
} from "./document-numbers";

export { EQUIPMENT_INVOICE_START_2026 };

export function formatEquipmentInvoiceNumber(
  year: number,
  sequence: number
): string {
  return formatEquipmentDocumentNumber(year, "MAT", sequence);
}
