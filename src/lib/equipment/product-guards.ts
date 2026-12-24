import type {
  EquipmentOrderStatus,
  EquipmentSupplierStatus,
  EquipmentVariant,
} from "./types";

const OPEN_ORDER_STATUSES: ReadonlySet<EquipmentOrderStatus> = new Set([
  "submitted",
  "preparing",
  "ready",
]);

const OPEN_SUPPLIER_STATUSES: ReadonlySet<EquipmentSupplierStatus> = new Set([
  "draft",
  "ordered",
]);

export function equipmentProductDeleteBlock(params: {
  productId: string;
  orders: Array<{
    status: EquipmentOrderStatus;
    lines: Array<{ productId: string }>;
  }>;
  supplierOrders: Array<{
    status: EquipmentSupplierStatus;
    lines: Array<{ productId: string }>;
  }>;
  stock: Array<{ productId: string; reserved: number }>;
}): string | null {
  const inOpenOrder = params.orders.some(
    (order) =>
      OPEN_ORDER_STATUSES.has(order.status) &&
      order.lines.some((line) => line.productId === params.productId)
  );
  if (inOpenOrder) {
    return "Cet article figure dans une commande en cours. Masque-le plutôt que de le supprimer.";
  }
  const inOpenPurchase = params.supplierOrders.some(
    (order) =>
      OPEN_SUPPLIER_STATUSES.has(order.status) &&
      order.lines.some((line) => line.productId === params.productId)
  );
  if (inOpenPurchase) {
    return "Cet article figure dans un achat fournisseur en cours.";
  }
  const reserved = params.stock.some(
    (record) => record.productId === params.productId && record.reserved > 0
  );
  if (reserved) {
    return "Du stock est encore réservé pour cet article.";
  }
  return null;
}

export function equipmentVariantRemovalBlock(params: {
  productId: string;
  previous: EquipmentVariant[];
  next: EquipmentVariant[];
  stock: Array<{
    productId: string;
    variantId: string;
    available: number;
    reserved: number;
  }>;
}): string | null {
  const nextIds = new Set(params.next.map((variant) => variant.id));
  for (const variant of params.previous) {
    if (nextIds.has(variant.id)) continue;
    const record = params.stock.find(
      (item) =>
        item.productId === params.productId && item.variantId === variant.id
    );
    if ((record?.reserved ?? 0) > 0) {
      return "Une déclinaison a encore du stock réservé.";
    }
    if ((record?.available ?? 0) > 0) {
      return "Vide le stock d’une déclinaison avant de la retirer.";
    }
  }
  return null;
}
