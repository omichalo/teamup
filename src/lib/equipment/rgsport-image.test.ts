import { assertAllowedRgSportImageUrl } from "./rgsport-image";

describe("assertAllowedRgSportImageUrl", () => {
  it("accepts the RG Sport boutique and image CDN", () => {
    expect(
      assertAllowedRgSportImageUrl(
        "https://clients2c.mcn-info.com/rgsport-boutique.com/FICHIERS/produit/17705/img/img-1.webp"
      ).hostname
    ).toBe("clients2c.mcn-info.com");
  });

  it("rejects http and unknown hosts", () => {
    expect(() =>
      assertAllowedRgSportImageUrl("http://clients2c.mcn-info.com/photo.webp")
    ).toThrow("URL photo RG Sport invalide");
    expect(() =>
      assertAllowedRgSportImageUrl("https://evil.example/photo.webp")
    ).toThrow("Hôte photo RG Sport non autorisé");
  });
});
