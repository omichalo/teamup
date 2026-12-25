import type { DocumentData } from "firebase-admin/firestore";
import {
  EQUIPMENT_ORDER_STATUSES,
  EQUIPMENT_PAYMENT_METHODS,
  EQUIPMENT_PAYMENT_MODES,
  EQUIPMENT_PAYMENT_STATUSES,
  EQUIPMENT_STOCK_MOVEMENT_KINDS,
  EQUIPMENT_SUPPLIER_STATUSES,
  type EquipmentCategory,
  type EquipmentOrder,
  type EquipmentOrderLine,
  type EquipmentProduct,
  type EquipmentStockMovement,
  type EquipmentStockRecord,
  type EquipmentSupplierOrder,
  type EquipmentVariant,
} from "./types";
import { parseEquipmentInvoiceSnapshot } from "./invoice-snapshot";
import {
  DEFAULT_EQUIPMENT_PARTNER_ID,
  isEquipmentPartnerId,
  resolveEquipmentPartner,
} from "./partners";
import { resolveTracksStock } from "./product-kind";
import { serializeEquipmentPublicPriceCents } from "./public-price";
import { defaultVariant } from "./variants";

function asString(value: unknown, fallback = ""): string {
  return typeof value === "string" ? value : fallback;
}

function asNumber(value: unknown, fallback = 0): number {
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}

function asIso(value: unknown): string {
  if (typeof value === "string") return value;
  if (
    value &&
    typeof value === "object" &&
    "toDate" in value &&
    typeof (value as { toDate?: unknown }).toDate === "function"
  ) {
    return (value as { toDate: () => Date }).toDate().toISOString();
  }
  return new Date().toISOString();
}

function asCategory(value: unknown): EquipmentCategory {
  return typeof value === "string" && value.trim() ? value.trim() : "accessoires";
}

function parseVariant(value: unknown): EquipmentVariant {
  const data = (value ?? {}) as Record<string, unknown>;
  return {
    id: asString(data.id, "default"),
    thickness: typeof data.thickness === "string" ? data.thickness : null,
    color: typeof data.color === "string" ? data.color : null,
    size: typeof data.size === "string" ? data.size : null,
    handle: typeof data.handle === "string" ? data.handle : null,
  };
}

export function serializeProduct(
  id: string,
  data: DocumentData
): EquipmentProduct {
  const variants = Array.isArray(data.variants)
    ? data.variants.map(parseVariant)
    : [defaultVariant()];
  const category = asCategory(data.category);
  const partner = resolveEquipmentPartner(data as Record<string, unknown>);
  return {
    id,
    name: asString(data.name),
    category,
    description: asString(data.description),
    priceCents:
      typeof data.priceCents === "number" ? data.priceCents : null,
    publicPriceCents: serializeEquipmentPublicPriceCents(
      data.publicPriceCents,
      partner
    ),
    variants: variants.length > 0 ? variants : [defaultVariant()],
    imagePath: typeof data.imagePath === "string" ? data.imagePath : null,
    imagePaths: Array.isArray(data.imagePaths)
      ? data.imagePaths.filter((value): value is string => typeof value === "string")
      : typeof data.imagePath === "string"
        ? [data.imagePath]
        : [],
    partner,
    tracksStock: resolveTracksStock(data.tracksStock, category),
    active: data.active !== false,
    featured: data.featured === true,
    createdAt: asIso(data.createdAt),
    updatedAt: asIso(data.updatedAt),
  };
}

export function serializeStock(
  sku: string,
  data: DocumentData
): EquipmentStockRecord {
  return {
    sku,
    productId: asString(data.productId),
    variantId: asString(data.variantId, "default"),
    available: asNumber(data.available),
    reserved: asNumber(data.reserved),
    updatedAt: asIso(data.updatedAt),
  };
}

export function serializeMovement(
  id: string,
  data: DocumentData
): EquipmentStockMovement {
  const kind = EQUIPMENT_STOCK_MOVEMENT_KINDS.includes(
    data.kind as EquipmentStockMovement["kind"]
  )
    ? (data.kind as EquipmentStockMovement["kind"])
    : "adjust";
  return {
    id,
    sku: asString(data.sku),
    productId: asString(data.productId),
    variantId: asString(data.variantId, "default"),
    kind,
    quantity: asNumber(data.quantity),
    reason: asString(data.reason),
    orderId: typeof data.orderId === "string" ? data.orderId : null,
    supplierOrderId:
      typeof data.supplierOrderId === "string" ? data.supplierOrderId : null,
    actorUid: asString(data.actorUid),
    createdAt: asIso(data.createdAt),
  };
}

function parseLine(value: unknown): EquipmentOrderLine {
  const data = (value ?? {}) as Record<string, unknown>;
  return {
    id: asString(data.id),
    productId: asString(data.productId),
    variantId: asString(data.variantId, "default"),
    name: asString(data.name),
    variantLabel: asString(data.variantLabel, "Standard"),
    quantity: asNumber(data.quantity, 1),
    unitPriceCents: asNumber(data.unitPriceCents),
    reservedQty: asNumber(data.reservedQty),
    toOrderQty: asNumber(data.toOrderQty),
    fulfilledFromStockQty: asNumber(data.fulfilledFromStockQty),
  };
}

export function serializeOrder(id: string, data: DocumentData): EquipmentOrder {
  const status = EQUIPMENT_ORDER_STATUSES.includes(
    data.status as EquipmentOrder["status"]
  )
    ? (data.status as EquipmentOrder["status"])
    : "submitted";
  const paymentStatus = EQUIPMENT_PAYMENT_STATUSES.includes(
    data.paymentStatus as EquipmentOrder["paymentStatus"]
  )
    ? (data.paymentStatus as EquipmentOrder["paymentStatus"])
    : "unpaid";
  const paymentMode = EQUIPMENT_PAYMENT_MODES.includes(
    data.paymentMode as EquipmentOrder["paymentMode"]
  )
    ? (data.paymentMode as EquipmentOrder["paymentMode"])
    : "pay_later";
  const paymentMethod = EQUIPMENT_PAYMENT_METHODS.includes(
    data.paymentMethod as NonNullable<EquipmentOrder["paymentMethod"]>
  )
    ? (data.paymentMethod as EquipmentOrder["paymentMethod"])
    : null;
  return {
    id,
    orderNumber: asString(data.orderNumber, id),
    beneficiaryRegistrationId:
      typeof data.beneficiaryRegistrationId === "string"
        ? data.beneficiaryRegistrationId
        : null,
    beneficiaryUid:
      typeof data.beneficiaryUid === "string" ? data.beneficiaryUid : null,
    beneficiaryName: asString(data.beneficiaryName),
    beneficiaryEmail:
      typeof data.beneficiaryEmail === "string" ? data.beneficiaryEmail : null,
    placedByUid: asString(data.placedByUid),
    placedByRole: asString(data.placedByRole),
    placedByName: asString(data.placedByName),
    lines: Array.isArray(data.lines) ? data.lines.map(parseLine) : [],
    totalCents: asNumber(data.totalCents),
    status,
    paymentStatus,
    paymentMode,
    paymentMethod,
    invoiceNumber:
      typeof data.invoiceNumber === "string" ? data.invoiceNumber : null,
    invoiceIssuedAt:
      typeof data.invoiceIssuedAt === "string" ? data.invoiceIssuedAt : null,
    invoiceSnapshot: parseEquipmentInvoiceSnapshot(
      data.invoiceSnapshot,
      typeof data.invoiceNumber === "string" ? data.invoiceNumber : null
    ),
    receiptNumber:
      typeof data.receiptNumber === "string" ? data.receiptNumber : null,
    receiptIssuedAt:
      typeof data.receiptIssuedAt === "string" ? data.receiptIssuedAt : null,
    paidAt: typeof data.paidAt === "string" ? data.paidAt : null,
    creditNoteNumber:
      typeof data.creditNoteNumber === "string" ? data.creditNoteNumber : null,
    creditNoteIssuedAt:
      typeof data.creditNoteIssuedAt === "string"
        ? data.creditNoteIssuedAt
        : null,
    stripeCheckoutSessionId:
      typeof data.stripeCheckoutSessionId === "string"
        ? data.stripeCheckoutSessionId
        : null,
    pickupSiteId:
      typeof data.pickupSiteId === "string" ? data.pickupSiteId : null,
    pickupSiteLabel:
      typeof data.pickupSiteLabel === "string" ? data.pickupSiteLabel : null,
    notes: asString(data.notes),
    createdAt: asIso(data.createdAt),
    updatedAt: asIso(data.updatedAt),
  };
}

export function serializeSupplierOrder(
  id: string,
  data: DocumentData
): EquipmentSupplierOrder {
  const status = EQUIPMENT_SUPPLIER_STATUSES.includes(
    data.status as EquipmentSupplierOrder["status"]
  )
    ? (data.status as EquipmentSupplierOrder["status"])
    : "draft";
  return {
    id,
    partnerId: isEquipmentPartnerId(data.partnerId)
      ? data.partnerId
      : DEFAULT_EQUIPMENT_PARTNER_ID,
    status,
    lines: Array.isArray(data.lines)
      ? data.lines.map((line) => {
          const item = (line ?? {}) as Record<string, unknown>;
          return {
            productId: asString(item.productId),
            variantId: asString(item.variantId, "default"),
            name: asString(item.name),
            variantLabel: asString(item.variantLabel, "Standard"),
            quantity: asNumber(item.quantity, 1),
            partnerSku:
              typeof item.partnerSku === "string" && item.partnerSku.trim()
                ? item.partnerSku.trim()
                : null,
            receivedQty:
              typeof item.receivedQty === "number" &&
              Number.isFinite(item.receivedQty)
                ? Math.max(0, Math.floor(item.receivedQty))
                : null,
          };
        })
      : [],
    notes: asString(data.notes),
    partnerOrderNumber:
      typeof data.partnerOrderNumber === "string" &&
      data.partnerOrderNumber.trim()
        ? data.partnerOrderNumber.trim()
        : null,
    orderedAt: typeof data.orderedAt === "string" ? data.orderedAt : null,
    dispatch: Array.isArray(data.dispatch)
      ? data.dispatch.map((site) => {
          const item = (site ?? {}) as Record<string, unknown>;
          const orders = Array.isArray(item.orders) ? item.orders : [];
          return {
            siteId: typeof item.siteId === "string" ? item.siteId : null,
            siteLabel: asString(item.siteLabel, "Site à préciser"),
            orders: orders.map((order) => {
              const row = (order ?? {}) as Record<string, unknown>;
              const lines = Array.isArray(row.lines) ? row.lines : [];
              return {
                orderId: asString(row.orderId),
                orderNumber: asString(row.orderNumber),
                beneficiaryName: asString(row.beneficiaryName),
                lines: lines.map((line) => {
                  const entry = (line ?? {}) as Record<string, unknown>;
                  return {
                    name: asString(entry.name),
                    variantLabel: asString(entry.variantLabel, "Standard"),
                    quantity: asNumber(entry.quantity, 1),
                  };
                }),
              };
            }),
          };
        })
      : null,
    createdAt: asIso(data.createdAt),
    updatedAt: asIso(data.updatedAt),
    receivedAt: typeof data.receivedAt === "string" ? data.receivedAt : null,
  };
}
