import type {
  EquipmentInvoiceSnapshot,
  EquipmentInvoiceSnapshotLine,
  EquipmentOrder,
} from "./types";

function snapshotLineFromOrder(
  line: EquipmentOrder["lines"][number]
): EquipmentInvoiceSnapshotLine {
  return {
    name: line.name,
    variantLabel: line.variantLabel,
    quantity: line.quantity,
    unitPriceCents: line.unitPriceCents,
  };
}

export function buildEquipmentInvoiceSnapshot(params: {
  order: EquipmentOrder;
  invoiceNumber: string;
  issuedAt: string;
}): EquipmentInvoiceSnapshot {
  return {
    invoiceNumber: params.invoiceNumber,
    issuedAt: params.issuedAt,
    orderNumber: params.order.orderNumber,
    beneficiaryName: params.order.beneficiaryName,
    pickupSiteLabel: params.order.pickupSiteLabel,
    lines: params.order.lines.map(snapshotLineFromOrder),
    totalCents: params.order.totalCents,
  };
}

export function parseEquipmentInvoiceSnapshot(
  value: unknown,
  fallbackInvoiceNumber: string | null
): EquipmentInvoiceSnapshot | null {
  if (!value || typeof value !== "object") return null;
  const data = value as Record<string, unknown>;
  const invoiceNumber =
    typeof data.invoiceNumber === "string"
      ? data.invoiceNumber
      : fallbackInvoiceNumber;
  if (!invoiceNumber) return null;
  const lines = Array.isArray(data.lines)
    ? data.lines.map((line) => {
        const item = (line ?? {}) as Record<string, unknown>;
        return {
          name: typeof item.name === "string" ? item.name : "",
          variantLabel:
            typeof item.variantLabel === "string" ? item.variantLabel : "Standard",
          quantity: typeof item.quantity === "number" ? item.quantity : 1,
          unitPriceCents:
            typeof item.unitPriceCents === "number" ? item.unitPriceCents : 0,
        };
      })
    : [];
  return {
    invoiceNumber,
    issuedAt:
      typeof data.issuedAt === "string" ? data.issuedAt : new Date().toISOString(),
    orderNumber: typeof data.orderNumber === "string" ? data.orderNumber : "",
    beneficiaryName:
      typeof data.beneficiaryName === "string" ? data.beneficiaryName : "",
    pickupSiteLabel:
      typeof data.pickupSiteLabel === "string" ? data.pickupSiteLabel : null,
    lines,
    totalCents: typeof data.totalCents === "number" ? data.totalCents : 0,
  };
}

export function resolveEquipmentInvoiceSnapshot(
  order: EquipmentOrder
): EquipmentInvoiceSnapshot | null {
  if (!order.invoiceNumber) return null;
  if (order.invoiceSnapshot) return order.invoiceSnapshot;
  return buildEquipmentInvoiceSnapshot({
    order,
    invoiceNumber: order.invoiceNumber,
    issuedAt: order.invoiceIssuedAt ?? order.createdAt,
  });
}
