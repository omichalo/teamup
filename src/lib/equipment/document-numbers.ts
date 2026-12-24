export type EquipmentDocumentSeries = "MAT" | "RMT" | "AVM";

/** Suite 2026 après le dernier numéro Excel `2026-MAT0275`. */
export const EQUIPMENT_INVOICE_START_2026 = 275;

export function formatEquipmentDocumentNumber(
  year: number,
  series: EquipmentDocumentSeries,
  sequence: number
): string {
  return `${year}-${series}${String(sequence).padStart(4, "0")}`;
}
