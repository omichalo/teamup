import { slugifyEquipmentId } from "./variants";
import {
  EQUIPMENT_CATEGORIES,
  EQUIPMENT_CATEGORY_LABELS,
  type EquipmentBuiltinCategory,
  type EquipmentCategoryRecord,
  type EquipmentPartnerMatch,
  type EquipmentVariantProfile,
} from "./types";

export const EQUIPMENT_CATEGORY_ID_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

const BUILTIN_PROFILES: Record<
  EquipmentBuiltinCategory,
  Pick<
    EquipmentCategoryRecord,
    "variantProfile" | "tracksStockDefault" | "partnerMatch" | "sortOrder"
  >
> = {
  bois: {
    variantProfile: "blade",
    tracksStockDefault: true,
    partnerMatch: "bois",
    sortOrder: 10,
  },
  revetements: {
    variantProfile: "rubber",
    tracksStockDefault: true,
    partnerMatch: "revetements",
    sortOrder: 20,
  },
  raquettes: {
    variantProfile: "simple",
    tracksStockDefault: true,
    partnerMatch: "raquettes",
    sortOrder: 30,
  },
  textile: {
    variantProfile: "textile",
    tracksStockDefault: true,
    partnerMatch: null,
    sortOrder: 40,
  },
  accessoires: {
    variantProfile: "simple",
    tracksStockDefault: true,
    partnerMatch: null,
    sortOrder: 50,
  },
  services: {
    variantProfile: "simple",
    tracksStockDefault: false,
    partnerMatch: null,
    sortOrder: 60,
  },
};

export function isEquipmentBuiltinCategory(
  value: string
): value is EquipmentBuiltinCategory {
  return (EQUIPMENT_CATEGORIES as readonly string[]).includes(value);
}

export function defaultEquipmentCategories(
  now = "1970-01-01T00:00:00.000Z"
): EquipmentCategoryRecord[] {
  return EQUIPMENT_CATEGORIES.map((id) => ({
    id,
    label: EQUIPMENT_CATEGORY_LABELS[id],
    archived: false,
    createdAt: now,
    updatedAt: now,
    ...BUILTIN_PROFILES[id],
  }));
}

export function equipmentCategoryIdFromLabel(label: string): string {
  return slugifyEquipmentId(label).slice(0, 80);
}

export function builtinEquipmentCategoryLabel(id: string): string {
  return isEquipmentBuiltinCategory(id) ? EQUIPMENT_CATEGORY_LABELS[id] : id;
}

export function equipmentCategoryLabel(
  id: string,
  categories: Array<Pick<EquipmentCategoryRecord, "id" | "label">> = []
): string {
  return (
    categories.find((category) => category.id === id)?.label ??
    builtinEquipmentCategoryLabel(id)
  );
}

export function variantProfileForCategory(
  categoryId: string,
  categories: Array<Pick<EquipmentCategoryRecord, "id" | "variantProfile">> = []
): EquipmentVariantProfile {
  const found = categories.find((category) => category.id === categoryId);
  if (found) return found.variantProfile;
  if (isEquipmentBuiltinCategory(categoryId)) {
    return BUILTIN_PROFILES[categoryId].variantProfile;
  }
  return "simple";
}

export function tracksStockDefaultForCategory(
  categoryId: string,
  categories: Array<
    Pick<EquipmentCategoryRecord, "id" | "tracksStockDefault">
  > = []
): boolean {
  const found = categories.find((category) => category.id === categoryId);
  if (found) return found.tracksStockDefault;
  if (isEquipmentBuiltinCategory(categoryId)) {
    return BUILTIN_PROFILES[categoryId].tracksStockDefault;
  }
  return true;
}

export function partnerMatchForCategory(
  categoryId: string,
  categories: Array<Pick<EquipmentCategoryRecord, "id" | "partnerMatch">> = []
): EquipmentPartnerMatch | null {
  const found = categories.find((category) => category.id === categoryId);
  if (found) return found.partnerMatch;
  if (isEquipmentBuiltinCategory(categoryId)) {
    return BUILTIN_PROFILES[categoryId].partnerMatch;
  }
  return null;
}
