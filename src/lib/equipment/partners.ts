export const EQUIPMENT_PARTNER_IDS = ["rgsport"] as const;

export type EquipmentPartnerId = (typeof EQUIPMENT_PARTNER_IDS)[number];

export type EquipmentPartnerLink = {
  id: EquipmentPartnerId;
  productRef: string | null;
  sku: string | null;
  url: string | null;
  publicPriceCents: number | null;
};

export const EQUIPMENT_PARTNER_LABELS: Record<EquipmentPartnerId, string> = {
  rgsport: "RG Sport",
};

export const DEFAULT_EQUIPMENT_PARTNER_ID: EquipmentPartnerId = "rgsport";

export function isEquipmentPartnerId(
  value: unknown
): value is EquipmentPartnerId {
  return (
    typeof value === "string" &&
    (EQUIPMENT_PARTNER_IDS as readonly string[]).includes(value)
  );
}

export function equipmentPartnerLabel(
  partnerId: EquipmentPartnerId | null | undefined
): string | null {
  if (!partnerId) return null;
  return EQUIPMENT_PARTNER_LABELS[partnerId];
}

function asNullableString(value: unknown): string | null {
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

function asNullablePrice(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

export function parseEquipmentPartnerLink(
  value: unknown
): EquipmentPartnerLink | null {
  if (!value || typeof value !== "object") return null;
  const data = value as Record<string, unknown>;
  if (!isEquipmentPartnerId(data.id)) return null;
  return {
    id: data.id,
    productRef: asNullableString(data.productRef),
    sku: asNullableString(data.sku),
    url: asNullableString(data.url),
    publicPriceCents: asNullablePrice(data.publicPriceCents),
  };
}

export function partnerLinkFromLegacyFields(data: {
  supplierUrl?: unknown;
  supplierRef?: unknown;
  supplierSku?: unknown;
  publicPriceCents?: unknown;
}): EquipmentPartnerLink | null {
  const productRef = asNullableString(data.supplierRef);
  const sku = asNullableString(data.supplierSku);
  const url = asNullableString(data.supplierUrl);
  const publicPriceCents = asNullablePrice(data.publicPriceCents);
  if (!productRef && !sku && !url && publicPriceCents == null) return null;
  return {
    id: "rgsport",
    productRef,
    sku,
    url,
    publicPriceCents,
  };
}

export function resolveEquipmentPartner(
  data: Record<string, unknown>
): EquipmentPartnerLink | null {
  if ("partner" in data) {
    return parseEquipmentPartnerLink(data.partner);
  }
  return partnerLinkFromLegacyFields(data);
}

export function equipmentPartnerSku(
  partner: EquipmentPartnerLink | null | undefined
): string | null {
  return partner?.sku ?? null;
}

export function rgSportPartnerLink(input: {
  productRef: string;
  sku: string | null;
  url: string;
  publicPriceCents: number | null;
}): EquipmentPartnerLink {
  return {
    id: "rgsport",
    productRef: input.productRef,
    sku: input.sku,
    url: input.url,
    publicPriceCents: input.publicPriceCents,
  };
}

export function resolveProductPartnerWrite(
  input: {
    partner?: EquipmentPartnerLink | null | undefined;
    supplierUrl?: string | null | undefined;
    supplierRef?: string | null | undefined;
    supplierSku?: string | null | undefined;
    publicPriceCents?: number | null | undefined;
  },
  existing: EquipmentPartnerLink | null = null
): EquipmentPartnerLink | null {
  if (input.partner !== undefined) {
    return input.partner;
  }
  const legacy = partnerLinkFromLegacyFields(input);
  if (legacy) return legacy;
  return existing;
}
