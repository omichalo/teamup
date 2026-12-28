import type { EquipmentOrder } from "./types";

export function equipmentOrderSummary(
  order: Pick<EquipmentOrder, "lines">
): string {
  const first = order.lines[0];
  if (!first) return "Aucun article";
  const extra = order.lines.length - 1;
  const head = `${first.quantity} × ${first.name}`;
  return extra > 0
    ? `${head} · +${extra} article${extra > 1 ? "s" : ""}`
    : head;
}

export function formatEquipmentOrderDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("fr-FR", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}
