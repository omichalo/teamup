export type EquipmentStockAvailability =
  | "in_stock"
  | "partial"
  | "to_order"
  | "service";

export type EquipmentStockSummary = {
  kind: EquipmentStockAvailability;
  quantity: number;
};

export function summarizeEquipmentStock(product: {
  tracksStock: boolean;
  variants: Array<{ id: string }>;
  stockByVariant: Record<string, number>;
}): EquipmentStockSummary {
  if (!product.tracksStock) {
    return { kind: "service", quantity: 0 };
  }
  const variantIds =
    product.variants.length > 0
      ? product.variants.map((variant) => variant.id)
      : Object.keys(product.stockByVariant);
  const quantities = variantIds.map((id) =>
    Math.max(product.stockByVariant[id] ?? 0, 0)
  );
  const quantity = quantities.reduce((sum, qty) => sum + qty, 0);
  const stocked = quantities.filter((qty) => qty > 0).length;
  if (stocked === 0) return { kind: "to_order", quantity: 0 };
  if (variantIds.length > 1 && stocked < variantIds.length) {
    return { kind: "partial", quantity };
  }
  return { kind: "in_stock", quantity };
}

export function equipmentStockChipLabel(
  summary: EquipmentStockSummary
): string | null {
  if (summary.kind === "service") return null;
  if (summary.kind === "to_order") return "À commander";
  if (summary.kind === "partial") {
    return `Stock partiel · ${summary.quantity}`;
  }
  return `En stock · ${summary.quantity}`;
}

export function equipmentStockChipColor(
  summary: EquipmentStockSummary
): "success" | "warning" | "default" {
  if (summary.kind === "in_stock") return "success";
  if (summary.kind === "partial") return "warning";
  return "default";
}
