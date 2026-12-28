import { canPreviewEquipmentCatalog } from "./access";
import type { UserRole } from "@/lib/auth/roles";

export type EquipmentReleaseMode = "disabled" | "preparation" | "open";
export type EquipmentCapability = "catalog" | "sales";

export function parseEquipmentReleaseMode(value: unknown): EquipmentReleaseMode {
  return value === "open" || value === "preparation" ? value : "disabled";
}

/** Existing role checks still apply in open mode. Preparation catalogue is admin and secretary only. */
export function equipmentCapabilityAllowed(
  mode: EquipmentReleaseMode,
  capability: EquipmentCapability,
  role?: UserRole
): boolean {
  if (mode === "open") return true;
  return mode === "preparation" && capability === "catalog" &&
    Boolean(role && canPreviewEquipmentCatalog(role));
}

export function equipmentLinkVisible(
  href: string,
  mode: EquipmentReleaseMode,
  role?: UserRole
): boolean {
  if (href !== "/club/materiel" && !href.startsWith("/club/materiel/")) return true;
  if (href === "/club/materiel" || href === "/club/materiel/gestion") {
    return equipmentCapabilityAllowed(mode, "catalog", role);
  }
  return equipmentCapabilityAllowed(mode, "sales", role);
}
