import {
  mergeLoadedPlayersWithRoster,
  splitMergedPlayersByTab,
} from "./load-merged-players";
import type { Player } from "@/types/team-management";

jest.mock("./client", () => ({
  fetchChampionshipRoster: jest.fn(),
}));

import { fetchChampionshipRoster } from "./client";

const mockFetchRoster = fetchChampionshipRoster as jest.MockedFunction<
  typeof fetchChampionshipRoster
>;

function player(partial: Partial<Player> & Pick<Player, "id" | "name" | "firstName">): Player {
  return {
    license: partial.id,
    typeLicence: "",
    gender: "M",
    nationality: "FR",
    isActive: false,
    createdAt: new Date(),
    updatedAt: new Date(),
    preferredTeams: { masculine: [], feminine: [] },
    participation: {},
    ...partial,
  };
}

describe("mergeLoadedPlayersWithRoster", () => {
  beforeEach(() => {
    mockFetchRoster.mockReset();
  });

  it("strips mirror burnout when roster fetch fails", async () => {
    mockFetchRoster.mockRejectedValue(new Error("roster down"));
    const merged = await mergeLoadedPlayersWithRoster([
      player({
        id: "7828116",
        name: "BEAUJARD",
        firstName: "Lionel",
        listedInClub: true,
        isActive: true,
        highestMasculineTeamNumberByPhase: { aller: 18, retour: 18 },
        masculineMatchesByTeamByPhase: { aller: { 17: 1, 18: 5 } },
        hasPlayedAtLeastOneMatch: true,
      }),
    ]);
    expect(merged).toHaveLength(1);
    expect(merged[0].highestMasculineTeamNumberByPhase).toBeUndefined();
    expect(merged[0].masculineMatchesByTeamByPhase).toBeUndefined();
    expect(merged[0].hasPlayedAtLeastOneMatch).toBe(false);
  });
});

describe("splitMergedPlayersByTab", () => {
  it("drops leftover players licensed at another club", () => {
    const split = splitMergedPlayersByTab([
      player({
        id: "7859322",
        name: "LECHEMINANT",
        firstName: "Claude",
        listedInClub: false,
        nomClub: "CHESNAY 78 AS",
        championshipAlerts: ["other_club"],
      }),
      player({
        id: "5984668",
        name: "NEMACIUC",
        firstName: "Mihai",
        listedInClub: true,
        championshipAlerts: ["fftt_sqy_unlicensed"],
      }),
    ]);
    expect(split.withoutLicense.map((item) => item.id)).toEqual(["5984668"]);
    expect(split.active).toHaveLength(0);
    expect(split.temporary).toHaveLength(0);
  });
});
