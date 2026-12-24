import { variantProfileForCategory } from "./categories";
import type {
  EquipmentCategory,
  EquipmentVariant,
  EquipmentVariantProfile,
} from "./types";

const RUBBER_THICKNESS = ["1.8", "2.0", "Max"];
const RUBBER_COLORS = ["Noir", "Rouge"];
const BLADE_HANDLES = ["Concave", "Droit", "Anatomique"];
const TEXTILE_SIZES = ["XS", "S", "M", "L", "XL", "XXL"];

export function normalizeEquipmentThickness(
  value: string | null | undefined
): string | null {
  if (!value) return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  if (trimmed === "2") return "2.0";
  return trimmed;
}

const HANDLE_NAME_SUFFIX = /\s+(concave|droit|anatomique)\s*$/i;

export function stripHandleFromProductName(name: string): string {
  return name.replace(HANDLE_NAME_SUFFIX, "").trim() || name.trim();
}

export function slugifyEquipmentId(name: string): string {
  return name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

export function defaultVariantsForProfile(
  profile: EquipmentVariantProfile
): EquipmentVariant[] {
  if (profile === "rubber") {
    const variants: EquipmentVariant[] = [];
    for (const thickness of RUBBER_THICKNESS) {
      for (const color of RUBBER_COLORS) {
        variants.push({
          id: variantId({ thickness, color, size: null, handle: null }),
          thickness,
          color,
          size: null,
          handle: null,
        });
      }
    }
    return variants;
  }
  if (profile === "blade") {
    return BLADE_HANDLES.map((handle) => ({
      id: variantId({ thickness: null, color: null, size: null, handle }),
      thickness: null,
      color: null,
      size: null,
      handle,
    }));
  }
  if (profile === "textile") {
    return TEXTILE_SIZES.map((size) => ({
      id: variantId({ thickness: null, color: null, size, handle: null }),
      thickness: null,
      color: null,
      size,
      handle: null,
    }));
  }
  return [defaultVariant()];
}

export function defaultVariantsForCategory(
  category: EquipmentCategory
): EquipmentVariant[] {
  return defaultVariantsForProfile(variantProfileForCategory(category));
}

export function defaultVariant(): EquipmentVariant {
  return {
    id: "default",
    thickness: null,
    color: null,
    size: null,
    handle: null,
  };
}

export function variantId(parts: {
  thickness: string | null;
  color: string | null;
  size: string | null;
  handle: string | null;
}): string {
  const tokens = [parts.thickness, parts.color, parts.size, parts.handle]
    .map((value) => (value ?? "").trim())
    .filter(Boolean)
    .map((value) => slugifyEquipmentId(value) || "x");
  return tokens.length > 0 ? tokens.join("__") : "default";
}

export function formatVariantLabel(variant: EquipmentVariant): string {
  const parts = [
    variant.thickness,
    variant.color,
    variant.size,
    variant.handle,
  ].filter((value): value is string => Boolean(value && value.trim()));
  return parts.length > 0 ? parts.join(" · ") : "Standard";
}

export function stockSku(productId: string, variantIdValue: string): string {
  return `${productId}__${variantIdValue}`;
}

export function findVariant(
  variants: EquipmentVariant[],
  variantIdValue: string
): EquipmentVariant | undefined {
  return variants.find((variant) => variant.id === variantIdValue);
}

export function ensureVariant(
  variants: EquipmentVariant[],
  input: {
    thickness?: string | null;
    color?: string | null;
    size?: string | null;
    handle?: string | null;
  }
): { variants: EquipmentVariant[]; variant: EquipmentVariant } {
  const thickness = normalizeEquipmentThickness(input.thickness);
  const next: EquipmentVariant = {
    id: variantId({
      thickness,
      color: input.color ?? null,
      size: input.size ?? null,
      handle: input.handle ?? null,
    }),
    thickness,
    color: input.color ?? null,
    size: input.size ?? null,
    handle: input.handle ?? null,
  };
  if (variants.some((variant) => variant.id === next.id)) {
    return {
      variants,
      variant: variants.find((variant) => variant.id === next.id) ?? next,
    };
  }
  return { variants: [...variants, next], variant: next };
}
