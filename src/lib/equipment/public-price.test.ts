import {
  clubSavingsCents,
  resolveEquipmentPublicPriceCents,
  serializeEquipmentPublicPriceCents,
  strikethroughPublicPriceCents,
} from "./public-price";
import { rgSportPartnerLink } from "./partners";

const partner = rgSportPartnerLink({
  productRef: "18052",
  sku: "BOI0033",
  url: "https://www.rgsport-boutique.com/produit/18052/bois",
  publicPriceCents: 12900,
});

describe("equipment public price", () => {
  it("préfère le prix public saisi dans le catalogue", () => {
    expect(
      resolveEquipmentPublicPriceCents({
        publicPriceCents: 9900,
        partner,
      })
    ).toBe(9900);
  });

  it("retombe sur le tarif RG Sport tant que le catalogue n’a pas de prix public", () => {
    expect(resolveEquipmentPublicPriceCents({ partner })).toBe(12900);
    expect(
      serializeEquipmentPublicPriceCents(undefined, partner)
    ).toBe(12900);
  });

  it("respecte un prix public volontairement vidé", () => {
    expect(
      resolveEquipmentPublicPriceCents({
        publicPriceCents: null,
        partner,
      })
    ).toBeNull();
    expect(serializeEquipmentPublicPriceCents(null, partner)).toBeNull();
  });

  it("barre le prix public seulement s’il dépasse le tarif club", () => {
    expect(strikethroughPublicPriceCents(9900, 12900)).toBe(12900);
    expect(strikethroughPublicPriceCents(12900, 12900)).toBeNull();
    expect(strikethroughPublicPriceCents(12900, 9900)).toBeNull();
    expect(strikethroughPublicPriceCents(9900, null)).toBeNull();
    expect(strikethroughPublicPriceCents(null, 12900)).toBeNull();
  });

  it("calcule l’économie club seulement si le prix public est plus élevé", () => {
    expect(clubSavingsCents(9900, 12900)).toBe(3000);
    expect(clubSavingsCents(12900, 12900)).toBeNull();
    expect(clubSavingsCents(12900, 9900)).toBeNull();
  });
});
