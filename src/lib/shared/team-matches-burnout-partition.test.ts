import {
  accumulateEquipesMatchCountsByGender,
  accumulatePlayedMatchCounts,
  classifyMatchChampionship,
  computeBurnedTeamFromCounts,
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
});
