import {
  normalizeLicenseUsage,
  serializeLicenseUsage,
} from "@/lib/club-registration/license-lookup";

describe("normalizeLicenseUsage", () => {
  it("conserve les compteurs du payload public", () => {
    expect(
      normalizeLicenseUsage({ blockingCount: 2, warningCount: 1 })
    ).toEqual({ blockingCount: 2, warningCount: 1 });
  });

  it("déduit les compteurs depuis l'ancien format à listes", () => {
    expect(
      normalizeLicenseUsage({
        blocking: [
          {
            id: "reg-1",
            firstName: "Ada",
            lastName: "Lovelace",
            displayName: "Ada Lovelace",
            status: "submitted",
          },
        ],
        warnings: [],
      })
    ).toEqual({
      blockingCount: 1,
      warningCount: 0,
      blocking: [
        {
          id: "reg-1",
          firstName: "Ada",
          lastName: "Lovelace",
          displayName: "Ada Lovelace",
          status: "submitted",
        },
      ],
      warnings: [],
    });
  });
});

describe("serializeLicenseUsage", () => {
  const usage = {
    blocking: [
      {
        id: "reg-1",
        firstName: "Ada",
        lastName: "Lovelace",
        displayName: "Ada Lovelace",
        status: "submitted",
      },
    ],
    warnings: [],
  };

  it("masque le détail hors staff", () => {
    expect(serializeLicenseUsage(usage, false)).toEqual({
      blockingCount: 1,
      warningCount: 0,
    });
  });

  it("renvoie le détail au staff", () => {
    expect(serializeLicenseUsage(usage, true)).toEqual({
      blockingCount: 1,
      warningCount: 0,
      blocking: usage.blocking,
      warnings: usage.warnings,
    });
  });
});
