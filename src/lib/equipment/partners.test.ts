import {
  partnerLinkFromLegacyFields,
  resolveEquipmentPartner,
  resolveProductPartnerWrite,
  rgSportPartnerLink,
} from "./partners";

describe("equipment partners", () => {
  it("treats a product without partner fields as unattached", () => {
    expect(resolveEquipmentPartner({ name: "Maillot du club" })).toBeNull();
    expect(resolveEquipmentPartner({ partner: null })).toBeNull();
  });

  it("reads an explicit RG Sport link and legacy supplier fields", () => {
    expect(
      resolveEquipmentPartner({
        partner: {
          id: "rgsport",
          productRef: "18052",
          sku: "BOI0033",
          url: "https://www.rgsport-boutique.com/produit/18052/bois-andro-achanta-ci-off",
          publicPriceCents: 12900,
        },
      })
    ).toEqual({
      id: "rgsport",
      productRef: "18052",
      sku: "BOI0033",
      url: "https://www.rgsport-boutique.com/produit/18052/bois-andro-achanta-ci-off",
      publicPriceCents: 12900,
    });
    expect(
      partnerLinkFromLegacyFields({
        supplierRef: "18052",
        supplierSku: "BOI0033",
      })?.id
    ).toBe("rgsport");
  });

  it("keeps an explicit detach and accepts a future partner id only from the registry", () => {
    const existing = rgSportPartnerLink({
      productRef: "18052",
      sku: "BOI0033",
      url: "https://www.rgsport-boutique.com/produit/18052/bois",
      publicPriceCents: 12900,
    });
    expect(resolveProductPartnerWrite({ partner: null }, existing)).toBeNull();
    expect(
      resolveEquipmentPartner({
        partner: { id: "autre-fournisseur", sku: "X1" },
      })
    ).toBeNull();
  });
});
