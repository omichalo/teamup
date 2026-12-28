import { getEnabledSites } from "@/lib/club-registration-config/helpers";
import { OPEN_ENROLLMENT_SITE_ID } from "@/lib/club-registration-config/open-enrollment";
import { formatRegistrationSiteLabel } from "@/lib/club-registration-config/site-display";
import type { RegistrationConfigV1 } from "@/lib/club-registration-config/types";
import type { EquipmentPickupSite } from "./types";

export function listEquipmentPickupSitesFromConfig(
  config: RegistrationConfigV1
): EquipmentPickupSite[] {
  return getEnabledSites(config)
    .filter((site) => site.id !== OPEN_ENROLLMENT_SITE_ID)
    .map((site) => ({
      id: site.id,
      label: site.label,
      gymnasiumName: site.gymnasiumName?.trim() || null,
      displayLabel: formatRegistrationSiteLabel(site),
      linkedSectionIds: site.linkedSectionIds,
    }));
}

export function findEquipmentPickupSite(
  sites: readonly EquipmentPickupSite[],
  siteId: string
): EquipmentPickupSite | null {
  return sites.find((site) => site.id === siteId) ?? null;
}

export function suggestEquipmentPickupSiteId(
  sites: readonly EquipmentPickupSite[],
  mainSectionId: string | null | undefined
): string | null {
  const sectionId = mainSectionId?.trim();
  if (!sectionId) return null;
  const exact = sites.find((site) => site.id === sectionId);
  if (exact) return exact.id;
  const exclusive = sites.find(
    (site) =>
      site.linkedSectionIds.length === 1 && site.linkedSectionIds[0] === sectionId
  );
  if (exclusive) return exclusive.id;
  const linked = sites.find((site) => site.linkedSectionIds.includes(sectionId));
  return linked?.id ?? null;
}
