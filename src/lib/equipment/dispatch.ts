import {
  isEquipmentOrderPrepared,
  remainingReservedFromStock,
} from "./order-complete";
import type {
  EquipmentDispatchSite,
  EquipmentHandoffSite,
  EquipmentOrder,
  EquipmentProduct,
  EquipmentSupplierLine,
} from "./types";

const OPEN_STATUSES = new Set(["submitted", "preparing", "ready"]);

export type EquipmentReceiptAllocation = {
  orderId: string;
  lineId: string;
  productId: string;
  variantId: string;
  quantity: number;
};

function skuKey(productId: string, variantId: string): string {
  return `${productId}__${variantId}`;
}

function siteLabel(order: EquipmentOrder): string {
  return order.pickupSiteLabel?.trim() || "Site à préciser";
}

export function withPartnerSku(
  lines: Array<
    Omit<EquipmentSupplierLine, "partnerSku" | "receivedQty"> & {
      partnerSku?: string | null | undefined;
      receivedQty?: number | null | undefined;
    }
  >,
  products: EquipmentProduct[]
): EquipmentSupplierLine[] {
  return lines.map((line) => {
    const product = products.find((item) => item.id === line.productId);
    return {
      ...line,
      partnerSku: product?.partner?.sku ?? line.partnerSku ?? null,
      receivedQty: line.receivedQty ?? null,
    };
  });
}

export function splitSupplierLines(
  lines: EquipmentSupplierLine[],
  products: EquipmentProduct[],
  partnerId: "rgsport"
): {
  partnerLines: EquipmentSupplierLine[];
  otherLines: EquipmentSupplierLine[];
} {
  const partnerLines: EquipmentSupplierLine[] = [];
  const otherLines: EquipmentSupplierLine[] = [];
  for (const line of lines) {
    const product = products.find((item) => item.id === line.productId);
    if (product?.partner?.id === partnerId) partnerLines.push(line);
    else otherLines.push(line);
  }
  return { partnerLines, otherLines };
}

export function allocateReceiptToOrders(
  orders: EquipmentOrder[],
  received: Array<{ productId: string; variantId: string; quantity: number }>
): EquipmentReceiptAllocation[] {
  const remaining = new Map<string, number>();
  for (const line of received) {
    const key = skuKey(line.productId, line.variantId);
    remaining.set(key, (remaining.get(key) ?? 0) + line.quantity);
  }
  const allocations: EquipmentReceiptAllocation[] = [];
  const ordered = orders
    .filter((order) => OPEN_STATUSES.has(order.status))
    .slice()
    .sort((left, right) => left.createdAt.localeCompare(right.createdAt));
  for (const order of ordered) {
    for (const line of order.lines) {
      if (line.toOrderQty <= 0) continue;
      const key = skuKey(line.productId, line.variantId);
      const available = remaining.get(key) ?? 0;
      const quantity = Math.min(line.toOrderQty, available);
      if (quantity <= 0) continue;
      allocations.push({
        orderId: order.id,
        lineId: line.id,
        productId: line.productId,
        variantId: line.variantId,
        quantity,
      });
      remaining.set(key, available - quantity);
    }
  }
  return allocations;
}

export function buildDispatchSites(
  orders: EquipmentOrder[],
  allocations: EquipmentReceiptAllocation[]
): EquipmentDispatchSite[] {
  const bySite = new Map<string, EquipmentDispatchSite>();
  for (const allocation of allocations) {
    const order = orders.find((item) => item.id === allocation.orderId);
    const line = order?.lines.find((item) => item.id === allocation.lineId);
    if (!order || !line) continue;
    const key = order.pickupSiteId ?? "missing";
    const site = bySite.get(key) ?? {
      siteId: order.pickupSiteId,
      siteLabel: siteLabel(order),
      orders: [],
    };
    let target = site.orders.find((item) => item.orderId === order.id);
    if (!target) {
      target = {
        orderId: order.id,
        orderNumber: order.orderNumber,
        beneficiaryName: order.beneficiaryName,
        lines: [],
      };
      site.orders.push(target);
    }
    target.lines.push({
      name: line.name,
      variantLabel: line.variantLabel,
      quantity: allocation.quantity,
    });
    bySite.set(key, site);
  }
  return [...bySite.values()].sort((left, right) =>
    left.siteLabel.localeCompare(right.siteLabel, "fr")
  );
}

export function buildHandoffSites(orders: EquipmentOrder[]): EquipmentHandoffSite[] {
  const bySite = new Map<string, EquipmentHandoffSite>();
  const open = orders
    .filter((order) => OPEN_STATUSES.has(order.status))
    .slice()
    .sort((left, right) =>
      left.beneficiaryName.localeCompare(right.beneficiaryName, "fr")
    );
  for (const order of open) {
    const key = order.pickupSiteId ?? "missing";
    const site = bySite.get(key) ?? {
      siteId: order.pickupSiteId,
      siteLabel: siteLabel(order),
      orders: [],
    };
    const lines = order.lines.map((line) => ({
      name: line.name,
      variantLabel: line.variantLabel,
      quantity: line.quantity,
      missingQty: line.toOrderQty,
      unpickedQty: remainingReservedFromStock(line),
    }));
    site.orders.push({
      orderId: order.id,
      orderNumber: order.orderNumber,
      beneficiaryName: order.beneficiaryName,
      status: order.status,
      paymentStatus: order.paymentStatus,
      complete: isEquipmentOrderPrepared(order.lines),
      lines,
    });
    bySite.set(key, site);
  }
  return [...bySite.values()].sort((left, right) =>
    left.siteLabel.localeCompare(right.siteLabel, "fr")
  );
}
