import type { EquipmentPartnerId, EquipmentPartnerLink } from "./partners";

export type { EquipmentPartnerId, EquipmentPartnerLink };

export const EQUIPMENT_CATEGORIES = [
  "bois",
  "revetements",
  "raquettes",
  "textile",
  "accessoires",
  "services",
] as const;

export type EquipmentBuiltinCategory = (typeof EQUIPMENT_CATEGORIES)[number];
export type EquipmentCategory = string;

export const EQUIPMENT_CATEGORY_LABELS: Record<EquipmentBuiltinCategory, string> =
  {
    bois: "Bois",
    revetements: "Revêtements",
    raquettes: "Raquettes",
    textile: "Textile",
    accessoires: "Accessoires",
    services: "Services",
  };

export const EQUIPMENT_VARIANT_PROFILES = [
  "simple",
  "rubber",
  "blade",
  "textile",
] as const;

export type EquipmentVariantProfile =
  (typeof EQUIPMENT_VARIANT_PROFILES)[number];

export const EQUIPMENT_PARTNER_MATCHES = [
  "bois",
  "revetements",
  "raquettes",
] as const;

export type EquipmentPartnerMatch = (typeof EQUIPMENT_PARTNER_MATCHES)[number];

export type EquipmentCategoryRecord = {
  id: string;
  label: string;
  sortOrder: number;
  variantProfile: EquipmentVariantProfile;
  tracksStockDefault: boolean;
  partnerMatch: EquipmentPartnerMatch | null;
  archived: boolean;
  createdAt: string;
  updatedAt: string;
};

export type EquipmentVariant = {
  id: string;
  thickness: string | null;
  color: string | null;
  size: string | null;
  handle: string | null;
};

export type EquipmentProduct = {
  id: string;
  name: string;
  category: EquipmentCategory;
  description: string;
  priceCents: number | null;
  publicPriceCents: number | null;
  variants: EquipmentVariant[];
  imagePath: string | null;
  imagePaths: string[];
  partner: EquipmentPartnerLink | null;
  tracksStock: boolean;
  active: boolean;
  featured: boolean;
  createdAt: string;
  updatedAt: string;
};

export type EquipmentStockRecord = {
  sku: string;
  productId: string;
  variantId: string;
  available: number;
  reserved: number;
  updatedAt: string;
};

export const EQUIPMENT_STOCK_MOVEMENT_KINDS = [
  "inbound",
  "outbound",
  "adjust",
  "reserve",
  "release",
] as const;

export type EquipmentStockMovementKind =
  (typeof EQUIPMENT_STOCK_MOVEMENT_KINDS)[number];

export type EquipmentStockMovement = {
  id: string;
  sku: string;
  productId: string;
  variantId: string;
  kind: EquipmentStockMovementKind;
  quantity: number;
  reason: string;
  orderId: string | null;
  supplierOrderId: string | null;
  actorUid: string;
  createdAt: string;
};

export const EQUIPMENT_ORDER_STATUSES = [
  "submitted",
  "preparing",
  "ready",
  "delivered",
  "cancelled",
] as const;

export type EquipmentOrderStatus = (typeof EQUIPMENT_ORDER_STATUSES)[number];

export const EQUIPMENT_PAYMENT_STATUSES = [
  "unpaid",
  "paid",
  "cancelled",
] as const;

export type EquipmentPaymentStatus =
  (typeof EQUIPMENT_PAYMENT_STATUSES)[number];

export const EQUIPMENT_PAYMENT_MODES = ["pay_now", "pay_later"] as const;
export type EquipmentPaymentMode = (typeof EQUIPMENT_PAYMENT_MODES)[number];

export const EQUIPMENT_PAYMENT_METHODS = [
  "card",
  "cheque",
  "cash",
  "other",
] as const;
export type EquipmentPaymentMethod =
  (typeof EQUIPMENT_PAYMENT_METHODS)[number];

export type EquipmentOrderLine = {
  id: string;
  productId: string;
  variantId: string;
  name: string;
  variantLabel: string;
  quantity: number;
  unitPriceCents: number;
  reservedQty: number;
  toOrderQty: number;
  fulfilledFromStockQty: number;
};

export type EquipmentInvoiceSnapshotLine = {
  name: string;
  variantLabel: string;
  quantity: number;
  unitPriceCents: number;
};

/** Contenu figé de la facture MAT, jamais recalculé après émission. */
export type EquipmentInvoiceSnapshot = {
  invoiceNumber: string;
  issuedAt: string;
  orderNumber: string;
  beneficiaryName: string;
  pickupSiteLabel: string | null;
  lines: EquipmentInvoiceSnapshotLine[];
  totalCents: number;
};

export const EQUIPMENT_PAYMENT_METHOD_LABELS: Record<
  EquipmentPaymentMethod,
  string
> = {
  card: "Carte bancaire",
  cheque: "Chèque",
  cash: "Espèces",
  other: "Autre",
};

export type EquipmentOrder = {
  id: string;
  orderNumber: string;
  beneficiaryRegistrationId: string | null;
  beneficiaryUid: string | null;
  beneficiaryName: string;
  beneficiaryEmail: string | null;
  placedByUid: string;
  placedByRole: string;
  placedByName: string;
  lines: EquipmentOrderLine[];
  totalCents: number;
  status: EquipmentOrderStatus;
  paymentStatus: EquipmentPaymentStatus;
  paymentMode: EquipmentPaymentMode;
  paymentMethod: EquipmentPaymentMethod | null;
  invoiceNumber: string | null;
  invoiceIssuedAt: string | null;
  invoiceSnapshot: EquipmentInvoiceSnapshot | null;
  receiptNumber: string | null;
  receiptIssuedAt: string | null;
  paidAt: string | null;
  creditNoteNumber: string | null;
  creditNoteIssuedAt: string | null;
  stripeCheckoutSessionId: string | null;
  pickupSiteId: string | null;
  pickupSiteLabel: string | null;
  notes: string;
  createdAt: string;
  updatedAt: string;
};

export type EquipmentPickupSite = {
  id: string;
  label: string;
  gymnasiumName: string | null;
  displayLabel: string;
  linkedSectionIds: string[];
};

export const EQUIPMENT_SUPPLIER_STATUSES = [
  "draft",
  "ordered",
  "received",
  "cancelled",
] as const;

export type EquipmentSupplierStatus =
  (typeof EQUIPMENT_SUPPLIER_STATUSES)[number];

export type EquipmentSupplierLine = {
  productId: string;
  variantId: string;
  name: string;
  variantLabel: string;
  quantity: number;
  partnerSku: string | null;
  receivedQty: number | null;
};

export type EquipmentDispatchLine = {
  name: string;
  variantLabel: string;
  quantity: number;
};

export type EquipmentDispatchOrder = {
  orderId: string;
  orderNumber: string;
  beneficiaryName: string;
  lines: EquipmentDispatchLine[];
};

export type EquipmentDispatchSite = {
  siteId: string | null;
  siteLabel: string;
  orders: EquipmentDispatchOrder[];
};

export type EquipmentHandoffLine = {
  name: string;
  variantLabel: string;
  quantity: number;
  missingQty: number;
  unpickedQty: number;
};

export type EquipmentHandoffOrder = {
  orderId: string;
  orderNumber: string;
  beneficiaryName: string;
  status: EquipmentOrderStatus;
  paymentStatus: EquipmentPaymentStatus;
  complete: boolean;
  lines: EquipmentHandoffLine[];
};

export type EquipmentHandoffSite = {
  siteId: string | null;
  siteLabel: string;
  orders: EquipmentHandoffOrder[];
};

export type EquipmentSupplierOrder = {
  id: string;
  partnerId: EquipmentPartnerId;
  status: EquipmentSupplierStatus;
  lines: EquipmentSupplierLine[];
  notes: string;
  partnerOrderNumber: string | null;
  orderedAt: string | null;
  dispatch: EquipmentDispatchSite[] | null;
  createdAt: string;
  updatedAt: string;
  receivedAt: string | null;
};

export type EquipmentPublicProduct = EquipmentProduct & {
  categoryLabel: string;
  imageUrl: string | null;
  imageUrls: string[];
  stockByVariant: Record<string, number>;
  inStock: boolean;
};
