import {
  EQUIPMENT_GESTION_TAB_LABELS,
  equipmentGestionHref,
  equipmentGestionTabsForRole,
  parseEquipmentGestionTabParam,
  shouldRewriteEquipmentGestionTab,
} from "./gestion-tabs";

describe("equipmentGestionTabsForRole", () => {
  it("suit le circuit préparation, fournisseur, remise, impayés", () => {
    expect(
      equipmentGestionTabsForRole({ staff: true, canPay: true })
    ).toEqual([
      "preparation",
      "fournisseur",
      "remise",
      "impayes",
      "catalogue",
      "stock",
    ]);
  });

  it("masque Impayés pour le coach", () => {
    expect(
      equipmentGestionTabsForRole({ staff: true, canPay: false })
    ).toEqual(["preparation", "fournisseur", "remise", "catalogue", "stock"]);
  });

  it("ne garde que Impayés pour le trésorier", () => {
    expect(
      equipmentGestionTabsForRole({ staff: false, canPay: true })
    ).toEqual(["impayes"]);
  });
});

describe("parseEquipmentGestionTabParam", () => {
  const staffTabs = equipmentGestionTabsForRole({ staff: true, canPay: true });

  it("lit un onglet autorisé", () => {
    expect(parseEquipmentGestionTabParam("fournisseur", staffTabs)).toBe(
      "fournisseur"
    );
  });

  it("revient au premier onglet si le paramètre est inconnu ou interdit", () => {
    expect(parseEquipmentGestionTabParam("inconnu", staffTabs)).toBe(
      "preparation"
    );
    expect(
      parseEquipmentGestionTabParam("preparation", ["impayes"])
    ).toBe("impayes");
  });
});

describe("shouldRewriteEquipmentGestionTab", () => {
  it("ne réécrit pas l’URL tant que le rôle n’a pas encore d’onglets", () => {
    expect(
      shouldRewriteEquipmentGestionTab({
        allowed: [],
        requested: "fournisseur",
        resolved: "preparation",
      })
    ).toBe(false);
  });

  it("réécrit un onglet interdit une fois les onglets connus", () => {
    expect(
      shouldRewriteEquipmentGestionTab({
        allowed: ["impayes"],
        requested: "preparation",
        resolved: "impayes",
      })
    ).toBe(true);
  });
});

describe("EQUIPMENT_GESTION_TAB_LABELS", () => {
  it("nomme les files par le travail à faire", () => {
    expect(EQUIPMENT_GESTION_TAB_LABELS.preparation).toBe("À préparer");
    expect(EQUIPMENT_GESTION_TAB_LABELS.fournisseur).toBe("À commander");
    expect(EQUIPMENT_GESTION_TAB_LABELS.remise).toBe("À remettre");
  });
});

describe("equipmentGestionHref", () => {
  it("adresse l’onglet dans l’URL", () => {
    expect(equipmentGestionHref("impayes")).toBe(
      "/club/materiel/gestion?onglet=impayes"
    );
  });
});
