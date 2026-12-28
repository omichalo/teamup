import { matchRgSportCatalogProduct } from "./rgsport-match";
import type { RgSportIndexEntry } from "./rgsport-lookup";

function entry(id: string, slug: string): RgSportIndexEntry {
  return {
    id,
    slug,
    url: `https://www.rgsport-boutique.com/produit/${id}/${slug}`,
    label: slug.replace(/-/g, " "),
  };
}

const INDEX: RgSportIndexEntry[] = [
  entry("1", "revetement-andro-gtt-45"),
  entry("2", "revetement-yasaka-mark-v"),
  entry("3", "revetement-yasaka-mark-v-gps"),
  entry("4", "raquette-yasaka-mark-v"),
  entry("5", "revetement-andro-hexer-grip"),
  entry("6", "revetement-andro-hexer-grip-sfx"),
  entry("7", "bois-andro-timber-5-all"),
  entry("8", "revetement-andro-hy-q-48"),
  entry("9", "revetement-yasaka-antipower"),
  entry("10", "revetement-andro-blowfish"),
  entry("11", "revetement-andro-blowfish"),
  entry("12", "raquette-andro-buzzer-up-400-r"),
  entry("13", "raquette-andro-buzzer-comp-400-r"),
  entry("14", "bois-tibhar-fortino-pro"),
  entry("15", "bois-tibhar-fortino-performance"),
  entry("17", "bois-tibhar-fortino-force"),
  entry("18", "bois-tibhar-fortino-pro-dc-inside"),
  entry("16", "bois-andro-achanta-ci-off"),
  entry("19", "bois-tibhar-chila-off"),
  entry("20", "bois-gewo-an-jaehyun-carbon-basic"),
  entry("21", "revetement-tibhar-grass-d-tecs"),
  entry("22", "revetement-tibhar-grass-d-tecs-gs"),
  entry("23", "bois-donic-persson-powerallround"),
  entry("24", "bois-donic-persson-powerallround-senso-v1"),
  entry("25", "raquette-andro-ready-2-play-easy-kid"),
];

describe("matchRgSportCatalogProduct", () => {
  it("matches a unique rubber and ignores lots or variants", () => {
    expect(
      matchRgSportCatalogProduct(INDEX, {
        name: "GTT 45",
        category: "revetements",
      })?.id
    ).toBe("1");
    expect(
      matchRgSportCatalogProduct(INDEX, {
        name: "Mark V",
        category: "revetements",
      })?.id
    ).toBe("2");
    expect(
      matchRgSportCatalogProduct(INDEX, {
        name: "Andro Hexer Grip",
        category: "revetements",
      })?.id
    ).toBe("5");
    expect(
      matchRgSportCatalogProduct(INDEX, {
        name: "Mark V",
        category: "raquettes-club",
        partnerMatch: "raquettes",
      })?.id
    ).toBe("4");
  });

  it("matches compacted names and skips ambiguous club labels", () => {
    expect(
      matchRgSportCatalogProduct(INDEX, {
        name: "HYQ 48",
        category: "revetements",
      })?.id
    ).toBe("8");
    expect(
      matchRgSportCatalogProduct(INDEX, {
        name: "Yasaka Anti Power",
        category: "revetements",
      })?.id
    ).toBe("9");
    expect(
      matchRgSportCatalogProduct(INDEX, {
        name: "Bois Timber All",
        category: "bois",
      })
    ).toBeNull();
    expect(
      matchRgSportCatalogProduct(INDEX, {
        name: "Raquette Buzzer 400 R",
        category: "raquettes",
      })
    ).toBeNull();
    expect(
      matchRgSportCatalogProduct(INDEX, {
        name: "Bois Fortino",
        category: "bois",
      })
    ).toBeNull();
    expect(
      matchRgSportCatalogProduct(INDEX, {
        name: "Bois Fortino Force",
        category: "bois",
      })?.id
    ).toBe("17");
    expect(
      matchRgSportCatalogProduct(INDEX, {
        name: "Bois Fortino Performance",
        category: "bois",
      })?.id
    ).toBe("15");
  });

  it("dedupes identical sitemap slugs and skips services", () => {
    expect(
      matchRgSportCatalogProduct(INDEX, {
        name: "Blowfish",
        category: "revetements",
      })?.id
    ).toBe("10");
    expect(
      matchRgSportCatalogProduct(INDEX, {
        name: "Collage 1 plaque",
        category: "services",
        tracksStock: false,
      })
    ).toBeNull();
  });

  it("matches Achanta even when the club name kept a handle", () => {
    expect(
      matchRgSportCatalogProduct(INDEX, {
        name: "Bois Achanta Cl off concave",
        category: "bois",
      })?.id
    ).toBe("16");
  });

  it("matches unique RG Sport sheets with club spelling variants", () => {
    expect(
      matchRgSportCatalogProduct(INDEX, {
        name: "Bois Chila",
        category: "bois",
      })?.id
    ).toBe("19");
    expect(
      matchRgSportCatalogProduct(INDEX, {
        name: "An Jaehyoun Carbon Basic",
        category: "bois",
      })?.id
    ).toBe("20");
    expect(
      matchRgSportCatalogProduct(INDEX, {
        name: "Grass D-Tech",
        category: "revetements",
      })?.id
    ).toBe("21");
    expect(
      matchRgSportCatalogProduct(INDEX, {
        name: "Bois Donic Persson Power AR",
        category: "bois",
      })?.id
    ).toBe("23");
    expect(
      matchRgSportCatalogProduct(INDEX, {
        name: "easy kids",
        category: "raquettes",
      })
    ).toBeNull();
  });
});
