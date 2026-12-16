import { filterMemberCatalog } from "./member-catalog-filter";
import type { CampMemberSearchHit } from "./types";

function hit(
  partial: Pick<CampMemberSearchHit, "registrationId" | "firstName" | "lastName"> &
    Partial<CampMemberSearchHit>
): CampMemberSearchHit {
  return {
    displayName: `${partial.firstName} ${partial.lastName}`.trim(),
    birthDate: "",
    phone: "",
    email: "",
    alreadyEnrolled: false,
    missingCivilite: [],
    ...partial,
  };
}

describe("filterMemberCatalog", () => {
  const catalog = [
    hit({ registrationId: "1", firstName: "Alice", lastName: "Martin" }),
    hit({ registrationId: "2", firstName: "Bob", lastName: "Dupont" }),
    hit({ registrationId: "3", firstName: "Élodie", lastName: "Moingeon" }),
  ];

  it("requires at least 2 characters", () => {
    expect(filterMemberCatalog(catalog, "a")).toEqual([]);
    expect(filterMemberCatalog(catalog, "  ")).toEqual([]);
  });

  it("matches accent-insensitive tokens", () => {
    const hits = filterMemberCatalog(catalog, "elodie moi");
    expect(hits.map((h) => h.registrationId)).toEqual(["3"]);
  });

  it("matches last name alone", () => {
    const hits = filterMemberCatalog(catalog, "dup");
    expect(hits.map((h) => h.registrationId)).toEqual(["2"]);
  });
});
