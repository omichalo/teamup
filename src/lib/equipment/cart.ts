import type { EquipmentOrderLine, EquipmentProduct } from "./types";
import { findVariant, formatVariantLabel } from "./variants";

export type EquipmentCartItemInput = {
  productId: string;
  variantId: string;
  quantity: number;
};

export function computeOrderLines(params: {
  products: EquipmentProduct[];
  items: EquipmentCartItemInput[];
  sellableBySku: Record<string, number>;
}): EquipmentOrderLine[] {
  if (params.items.length === 0) {
    throw new Error("Le panier est vide");
  }
  return params.items.map((item, index) => {
    if (!Number.isInteger(item.quantity) || item.quantity <= 0) {
      throw new Error("Quantité invalide");
    }
    const product = params.products.find((entry) => entry.id === item.productId);
    if (!product || !product.active || product.priceCents == null) {
      throw new Error("Article indisponible");
    }
    const variant = findVariant(product.variants, item.variantId);
    if (!variant) {
      throw new Error("Variante indisponible");
    }
    const sku = `${product.id}__${variant.id}`;
    const sellable = product.tracksStock
      ? (params.sellableBySku[sku] ?? 0)
      : 0;
    const reservedQty = Math.min(item.quantity, Math.max(0, sellable));
    return {
      id: `line-${index + 1}`,
      productId: product.id,
      variantId: variant.id,
      name: product.name,
      variantLabel: formatVariantLabel(variant),
      quantity: item.quantity,
      unitPriceCents: product.priceCents,
      reservedQty,
      toOrderQty: product.tracksStock ? item.quantity - reservedQty : 0,
      fulfilledFromStockQty: 0,
    };
  });
}

export function orderTotalCents(lines: EquipmentOrderLine[]): number {
  return lines.reduce(
    (sum, line) => sum + line.unitPriceCents * line.quantity,
    0
  );
}
