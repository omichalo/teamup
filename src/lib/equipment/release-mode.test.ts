import { ALL_USER_ROLES } from "@/lib/auth/roles";
import { equipmentCapabilityAllowed, equipmentLinkVisible, parseEquipmentReleaseMode } from "./release-mode";

describe("equipment release gate policy", () => {
  it.each([undefined, null, "", "OPEN", "unknown", true, {}])("fails closed for %p", value => {
    expect(parseEquipmentReleaseMode(value)).toBe("disabled");
  });
  it.each(["open", "preparation", "disabled"] as const)("accepts %s", mode => {
    expect(parseEquipmentReleaseMode(mode)).toBe(mode);
  });
  it("allows all existing role checks to operate unmodified in open mode", () => {
    for (const role of [...ALL_USER_ROLES, undefined]) {
      expect(equipmentCapabilityAllowed("open", "catalog", role)).toBe(true);
      expect(equipmentCapabilityAllowed("open", "sales", role)).toBe(true);
    }
  });
  it("does not allow access to any equipment capability while disabled", () => {
    for (const role of [...ALL_USER_ROLES, undefined]) {
      expect(equipmentCapabilityAllowed("disabled", "catalog", role)).toBe(false);
      expect(equipmentCapabilityAllowed("disabled", "sales", role)).toBe(false);
    }
  });
  it("limits preparation catalogue to existing backoffice roles, and blocks sales for everyone", () => {
    const allowed = ["admin", "secretary", "coach", "treasurer"];
    for (const role of [...ALL_USER_ROLES, undefined]) {
      expect(equipmentCapabilityAllowed("preparation", "catalog", role)).toBe(allowed.includes(role ?? ""));
      expect(equipmentCapabilityAllowed("preparation", "sales", role)).toBe(false);
    }
  });
  it("only filters equipment links, not adhésion or other shared navigation", () => {
    for (const mode of ["disabled", "preparation", "open"] as const) {
      expect(equipmentLinkVisible("/club/mes-inscriptions", mode, "player")).toBe(true);
      expect(equipmentLinkVisible("/club/materiel", mode, "player")).toBe(mode === "open");
      expect(equipmentLinkVisible("/club/materiel/commandes", mode, "admin")).toBe(mode === "open");
      expect(equipmentLinkVisible("/club/materiel/gestion", mode, "admin")).toBe(mode !== "disabled");
    }
  });
});
