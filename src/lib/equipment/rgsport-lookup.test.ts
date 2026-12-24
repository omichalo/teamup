import { parseRgSportProductMedia, searchRgSportIndex } from "./rgsport-lookup";

describe("rgsport lookup search", () => {
  it("filters sitemap labels", () => {
    const hits = searchRgSportIndex(
      [
        {
          id: "1",
          slug: "raquette-buzzer-pro-500-rx",
          url: "https://example.test/1",
          label: "raquette buzzer pro 500 rx",
        },
        {
          id: "2",
          slug: "balle-tibhar",
          url: "https://example.test/2",
          label: "balle tibhar",
        },
      ],
      "buzzer"
    );
    expect(hits).toHaveLength(1);
    expect(hits[0]?.id).toBe("1");
  });

  it("finds a sheet when the club name skips the brand", () => {
    const hits = searchRgSportIndex(
      [
        {
          id: "23576",
          slug: "bois-tibhar-chila-off",
          url: "https://example.test/23576",
          label: "bois tibhar chila off",
        },
        {
          id: "2",
          slug: "balle-tibhar",
          url: "https://example.test/2",
          label: "balle tibhar",
        },
      ],
      "Bois Chila Off"
    );
    expect(hits.map((hit) => hit.id)).toEqual(["23576"]);
  });

  it("does not fill a brand-only search with unrelated sheets", () => {
    const hits = searchRgSportIndex(
      [
        {
          id: "1",
          slug: "colle-tibhar-power-glue",
          url: "https://example.test/1",
          label: "colle tibhar power glue",
        },
        {
          id: "2",
          slug: "revetement-butterfly-tenergy-05",
          url: "https://example.test/2",
          label: "revetement butterfly tenergy 05",
        },
      ],
      "Colle Butterfly"
    );
    expect(hits).toEqual([]);
  });

  it("matches club spelling variants and accents", () => {
    const hits = searchRgSportIndex(
      [
        {
          id: "25087",
          slug: "sac-a-dos-tibhar-shanghai",
          url: "https://example.test/25087",
          label: "sac a dos tibhar shanghai",
        },
        {
          id: "9",
          slug: "maillot-bleu",
          url: "https://example.test/9",
          label: "maillot bleu",
        },
      ],
      "Sac à Dos Thibar Shangai Bleu"
    );
    expect(hits[0]?.id).toBe("25087");
  });

  it("reads gallery images and the RG Sport reference", () => {
    const html = `
      <meta property="og:image" content="https://clients2c.mcn-info.com/rgsport-boutique.com/FICHIERS/produit/18052/img/img-1.webp">
      <script type="application/ld+json">{"@type":"Product","sku":"BOI0033","description":"<p>Bois Andro Achanta CI OFF.</p>","image":["https://clients2c.mcn-info.com/rgsport-boutique.com/FICHIERS/produit/18052/img/img-1.webp","https://clients2c.mcn-info.com/rgsport-boutique.com/FICHIERS/produit/18052/img/img-2.webp"]}</script>
    `;
    expect(parseRgSportProductMedia(html)).toEqual({
      sku: "BOI0033",
      description: "Bois Andro Achanta CI OFF.",
      imageUrls: [
        "https://clients2c.mcn-info.com/rgsport-boutique.com/FICHIERS/produit/18052/img/img-1.webp",
        "https://clients2c.mcn-info.com/rgsport-boutique.com/FICHIERS/produit/18052/img/img-2.webp",
      ],
    });
  });
});
