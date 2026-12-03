import {
  accumulateEquipesMatchCountsByGender,
  accumulatePlayedMatchCounts,
  classifyMatchChampionship,
  computeBurnedTeamFromCounts,
  filterMatchesToCurrentEpreuveGeneration,
  partitionMatchesByChampionship,
} from "./team-matches-burnout-partition";
import type { MatchData } from "./team-matches-sync-types";

function match(overrides: Partial<MatchData>): MatchData {
  return {
    id: "m1",
    ffttId: "fftt",
    teamNumber: 1,
    opponent: "ADV",
    opponentClub: "ADV",
    date: new Date(),
    location: "SQY",
    isHome: true,
    isExempt: false,
    isForfeit: false,
    phase: "aller",
    journee: 1,
    isFemale: false,
    division: "D1",
    teamId: "t1_aller",
    epreuve: "FED_Championnat de France par Equipes Masculin",
    idEpreuve: 18368,
    score: "14-10",
    result: "VICTOIRE",
    rencontreId: "1",
    equipeIds: { equipe1: "1", equipe2: "2" },
    lienDetails: "",
    ...overrides,
  };
}

const listPlayers =
  (licence: string) =>
  (): Array<{ licence?: string }> => [{ licence }];

describe("team-matches-burnout-partition", () => {
  it("classifies Paris by label even without a known id", () => {
    expect(
      classifyMatchChampionship({
        epreuve: "L08_Championnat de Paris IDF",
      })
    ).toBe("championnat_paris");
  });

  it("keeps Paris matches out of France burnout counts (Eddy case)", () => {
    const matches = [
      match({
        id: "paris1",
        teamNumber: 1,
        epreuve: "L08_Championnat de Paris IDF",
        idEpreuve: undefined,
        score: "18-14",
      }),
      match({
        id: "fr9",
        teamNumber: 9,
        score: "16-12",
      }),
      match({
        id: "fr18a",
        teamNumber: 18,
        score: "15-13",
      }),
      match({
        id: "fr18b",
        teamNumber: 18,
        score: "14-10",
      }),
      match({
        id: "fr18c",
        teamNumber: 18,
        score: "17-11",
      }),
      match({
        id: "fr18d",
        teamNumber: 18,
        score: "19-9",
      }),
    ];

    const { equipes, paris } = partitionMatchesByChampionship(matches);
    expect(paris).toHaveLength(1);
    expect(equipes).toHaveLength(5);

    const { masculin } = accumulateEquipesMatchCountsByGender(
      equipes,
      listPlayers("7834671")
    );
    const parisCounts = accumulatePlayedMatchCounts(
      paris,
      listPlayers("7834671")
    );

    expect(masculin.get("7834671")?.get("aller")).toEqual(
      new Map([
        [9, 1],
        [18, 4],
      ])
    );
    expect(parisCounts.get("7834671")?.get("aller")).toEqual(new Map([[1, 1]]));

    expect(
      computeBurnedTeamFromCounts(masculin.get("7834671")!.get("aller")!, {
        paris: false,
      })
    ).toBe(18);
    expect(
      computeBurnedTeamFromCounts(parisCounts.get("7834671")!.get("aller")!, {
        paris: true,
      })
    ).toBeNull();
  });

  it("applies Paris Article 12 threshold of 3 matches in a lower team", () => {
    expect(
      computeBurnedTeamFromCounts(
        {
          1: 2,
          2: 1,
        },
        { paris: true }
      )
    ).toBeNull();
    expect(
      computeBurnedTeamFromCounts(
        {
          1: 3,
          2: 1,
        },
        { paris: true }
      )
    ).toBe(2);
  });

  it("drops N-1 France/Paris matches when current generation is present", () => {
    const matches = [
      match({
        id: "old-fr",
        teamNumber: 18,
        idEpreuve: 15954,
        score: "14-10",
      }),
      match({
        id: "new-fr",
        teamNumber: 19,
        idEpreuve: 18368,
        score: "16-12",
      }),
      match({
        id: "old-paris",
        teamNumber: 2,
        idEpreuve: 15980,
        epreuve: "L08_Championnat de Paris IDF",
        score: "90-70",
      }),
      match({
        id: "new-paris",
        teamNumber: 2,
        idEpreuve: 18394,
        epreuve: "L08_Championnat de Paris IDF",
        score: "92-70",
      }),
    ];
    const filtered = filterMatchesToCurrentEpreuveGeneration(matches);
    expect(filtered.map((m) => m.id).sort()).toEqual(["new-fr", "new-paris"]);
    const { equipes, paris } = partitionMatchesByChampionship(matches);
    expect(equipes.map((m) => m.id)).toEqual(["new-fr"]);
    expect(paris.map((m) => m.id)).toEqual(["new-paris"]);
  });

  it("computes Beaujard-like France burn without Paris team 2 pollution", () => {
    const licence = "7828116";
    const matches = [
      match({
        id: "t10",
        teamNumber: 10,
        idEpreuve: 18368,
        score: "26-16",
      }),
      match({
        id: "t19",
        teamNumber: 19,
        idEpreuve: 18368,
        score: "24-18",
      }),
      match({
        id: "t24a",
        teamNumber: 24,
        idEpreuve: 18368,
        score: "26-16",
      }),
      match({
        id: "t24b",
        teamNumber: 24,
        idEpreuve: 18368,
        score: "17-25",
      }),
      match({
        id: "t24c",
        teamNumber: 24,
        idEpreuve: 18368,
        score: "21-21",
      }),
      match({
        id: "paris2",
        teamNumber: 2,
        idEpreuve: 18394,
        epreuve: "L08_Championnat de Paris IDF",
        score: "92-70",
      }),
      match({
        id: "old18",
        teamNumber: 18,
        idEpreuve: 15954,
        score: "20-22",
      }),
    ];
    const { equipes, paris } = partitionMatchesByChampionship(matches);
    expect(equipes).toHaveLength(5);
    expect(paris).toHaveLength(1);

    const { masculin } = accumulateEquipesMatchCountsByGender(
      equipes,
      listPlayers(licence)
    );
    const aller = masculin.get(licence)!.get("aller")!;
    expect(aller).toEqual(
      new Map([
        [10, 1],
        [19, 1],
        [24, 3],
      ])
    );
    expect(
      computeBurnedTeamFromCounts(aller, { paris: false })
    ).toBe(19);
  });

  it("computes BUI-like France burn without Paris team 3 pollution", () => {
    const licence = "7894577";
    const matches = [
      match({
        id: "paris3",
        teamNumber: 3,
        idEpreuve: 18394,
        epreuve: "L08_Championnat de Paris IDF",
        score: "14-49",
      }),
      match({
        id: "t11",
        teamNumber: 11,
        idEpreuve: 18368,
        score: "16-26",
      }),
      match({
        id: "t17",
        teamNumber: 17,
        idEpreuve: 18368,
        score: "24-18",
      }),
      match({
        id: "t19a",
        teamNumber: 19,
        idEpreuve: 18368,
        score: "19-23",
      }),
      match({
        id: "t19b",
        teamNumber: 19,
        idEpreuve: 18368,
        score: "23-19",
      }),
      match({
        id: "t23",
        teamNumber: 23,
        idEpreuve: 18368,
        score: "22-20",
      }),
    ];
    const { equipes, paris } = partitionMatchesByChampionship(matches);
    expect(equipes).toHaveLength(5);
    expect(paris).toHaveLength(1);

    const { masculin } = accumulateEquipesMatchCountsByGender(
      equipes,
      listPlayers(licence)
    );
    const parisCounts = accumulatePlayedMatchCounts(
      paris,
      listPlayers(licence)
    );
    const aller = masculin.get(licence)!.get("aller")!;
    expect(aller).toEqual(
      new Map([
        [11, 1],
        [17, 1],
        [19, 2],
        [23, 1],
      ])
    );
    expect(parisCounts.get(licence)?.get("aller")).toEqual(new Map([[3, 1]]));
    // Sans pollution Paris 3 : [11,17,19,19,23] → 2e match = 17 (pas 11)
    expect(computeBurnedTeamFromCounts(aller, { paris: false })).toBe(17);
    expect(
      computeBurnedTeamFromCounts(parisCounts.get(licence)!.get("aller")!, {
        paris: true,
      })
    ).toBeNull();
  });
});
