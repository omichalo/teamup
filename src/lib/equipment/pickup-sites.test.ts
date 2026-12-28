import { getDefaultRegistrationConfig } from "@/lib/club-registration-config/default-config";
import {
  listEquipmentPickupSitesFromConfig,
  suggestEquipmentPickupSiteId,
} from "./pickup-site-catalog";

describe("equipment pickup sites", () => {
  const sites = listEquipmentPickupSitesFromConfig(getDefaultRegistrationConfig());

  it("lists physical registration sites and excludes open enrollment", () => {
    expect(sites.map((site) => site.id)).toEqual(
      expect.arrayContaining([
        "voisins",
        "villepreux",
        "guyancourt",
        "la-verriere",
        "trappes",
        "magny",
      ])
    );
    expect(sites.some((site) => site.id === "sans-creneau")).toBe(false);
  });

  it("suggests the site matching the member main section", () => {
    expect(suggestEquipmentPickupSiteId(sites, "villepreux")).toBe("villepreux");
    expect(suggestEquipmentPickupSiteId(sites, "handisport")).toBe("vaucresson");
    expect(suggestEquipmentPickupSiteId(sites, "unknown")).toBeNull();
  });
});
