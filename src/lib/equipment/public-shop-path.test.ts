import { isPublicEquipmentShopPath } from "./public-shop-path";

describe("isPublicEquipmentShopPath", () => {
  it("ouvre la vitrine, le panier et une fiche", () => {
    expect(isPublicEquipmentShopPath("/club/materiel")).toBe(true);
    expect(isPublicEquipmentShopPath("/club/materiel/")).toBe(true);
    expect(isPublicEquipmentShopPath("/club/materiel/panier")).toBe(true);
    expect(isPublicEquipmentShopPath("/club/materiel/nuzn-48")).toBe(true);
  });

  it("garde commandes, gestion et finalisation derrière la connexion", () => {
    expect(isPublicEquipmentShopPath("/club/materiel/commandes")).toBe(false);
    expect(isPublicEquipmentShopPath("/club/materiel/commandes/abc")).toBe(
      false
    );
    expect(isPublicEquipmentShopPath("/club/materiel/gestion")).toBe(false);
    expect(isPublicEquipmentShopPath("/club/materiel/commande")).toBe(false);
    expect(isPublicEquipmentShopPath("/club/inscription")).toBe(false);
  });
});
