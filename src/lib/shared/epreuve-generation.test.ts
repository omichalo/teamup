import {
  EPREUVE_GENERATION_ID_PROXIMITY,
  filterToCurrentEpreuveGeneration,
  filterTrackedClubEquipesToCurrentGeneration,
  isSameEpreuveGeneration,
} from "./epreuve-generation";

describe("filterToCurrentEpreuveGeneration", () => {
  it("keeps France M/F of the current season and drops N-1", () => {
    const entities = [
      { id: "old-m", epreuveType: "championnat_equipes" as const, idEpreuve: 15954 },
      { id: "old-f", epreuveType: "championnat_equipes" as const, idEpreuve: 15955 },
      { id: "new-m", epreuveType: "championnat_equipes" as const, idEpreuve: 18368 },
      { id: "new-f", epreuveType: "championnat_equipes" as const, idEpreuve: 18369 },
      { id: "old-p", epreuveType: "championnat_paris" as const, idEpreuve: 15980 },
      { id: "new-p", epreuveType: "championnat_paris" as const, idEpreuve: 18394 },
    ];
    expect(
      filterToCurrentEpreuveGeneration(entities, (e) => e).map((e) => e.id)
    ).toEqual(["new-m", "new-f", "new-p"]);
  });

  it("keeps a single generation unchanged", () => {
    const entities = [
      { id: "a", epreuveType: "championnat_equipes" as const, idEpreuve: 15954 },
    ];
    expect(filterToCurrentEpreuveGeneration(entities, (e) => e)).toEqual(
      entities
    );
  });

  it("uses proximity so M/F pair of same season stay together", () => {
    expect(Math.abs(18369 - 18368)).toBeLessThanOrEqual(
      EPREUVE_GENERATION_ID_PROXIMITY
    );
    expect(18368 - 15954).toBeGreaterThan(EPREUVE_GENERATION_ID_PROXIMITY);
  });
});

describe("filterTrackedClubEquipesToCurrentGeneration", () => {
  it("drops untracked epreuves and old generation ids", () => {
    const equipes = [
      {
        idEpreuve: 15954,
        libelleEpreuve: "FED_Championnat de France par Equipes Masculin",
      },
      {
        idEpreuve: 18368,
        libelleEpreuve: "FED_Championnat de France par Equipes Masculin",
      },
      {
        idEpreuve: 99999,
        libelleEpreuve: "Critérium fédéral",
      },
    ];
    expect(
      filterTrackedClubEquipesToCurrentGeneration(equipes).map((e) => e.idEpreuve)
    ).toEqual([18368]);
  });
});

describe("isSameEpreuveGeneration", () => {
  it("treats France M/F pair as same generation and Paris N-1 as different", () => {
    expect(isSameEpreuveGeneration(18368, 18369)).toBe(true);
    expect(isSameEpreuveGeneration(18368, 15954)).toBe(false);
    expect(isSameEpreuveGeneration(18394, 15980)).toBe(false);
  });
});
