import {
  calculateFutureBurnout,
  calculateFutureBurnoutParis,
  extractTeamNumber,
  getParisTeamStructure,
  isMatchPlayed,
  validateTeamCompositionState,
} from "./index";

import type { EquipeWithMatches } from "@/hooks/useTeamData";
import type { Match } from "@/types";
import type { Player } from "@/types/team-management";

const createPlayer = (overrides: Partial<Player> = {}): Player => ({
  id: "p1",
  name: "Doe",
  firstName: "John",
  license: "123",
  typeLicence: "T",
  gender: "M",
  nationality: "FR",
  isActive: true,
  createdAt: new Date(),
  updatedAt: new Date(),
  preferredTeams: { masculine: [], feminine: [] },
  participation: {},
  points: 900,
  ...overrides,
});

const createEquipe = (id: string, name: string): EquipeWithMatches => ({
  team: {
    id,
    name,
    division: "D78_Departementale 1 Poule 1",
    number: 18,
    players: [],
    createdAt: new Date(),
    updatedAt: new Date(),
  },
  matches: [
    {
      id: "m1",
      opponent: "",
      phase: "aller",
      score: "0-0",
      journee: 6,
      result: "",
      isFemale: false,
    },
  ],
});

describe("compositions validators", () => {
  it("detects played matches using score and players", () => {
    const played: Match = {
      id: "m1",
      phase: "aller",
      journee: 1,
      score: "3-1",
      result: "VICTOIRE",
      joueursSQY: [],
    };

    const notPlayed: Match = {
      id: "m2",
      phase: "aller",
      journee: 2,
      score: "0-0",
      result: "À VENIR",
      joueursSQY: [],
    };

    expect(isMatchPlayed(played)).toBe(true);
    expect(isMatchPlayed(notPlayed)).toBe(false);
  });

  it("extracts team numbers from multiple formats", () => {
    expect(extractTeamNumber("SQY PING (3) - Phase 1")).toBe(3);
    expect(extractTeamNumber("SQY PING 7")).toBe(7);
    expect(extractTeamNumber("No number here")).toBe(0);
  });

  it("computes future burnout for classic championship", () => {
    const futureBurn = calculateFutureBurnout({ 1: 1, 3: 1 }, 2, "masculin");
    expect(futureBurn).toBe(2);
  });

  it("computes future burnout with Paris rules", () => {
    const futureBurn = calculateFutureBurnoutParis({ 1: 3, 3: 1 }, 4, "masculin");
    expect(futureBurn).toBe(4);
  });

  it("identifies Paris team structures", () => {
    expect(getParisTeamStructure("Excellence")).toEqual({
      groups: 3,
      playersPerGroup: 3,
      totalPlayers: 9,
    });
    expect(getParisTeamStructure("Promo Excellence")).toEqual({
      groups: 3,
      playersPerGroup: 3,
      totalPlayers: 9,
    });
    expect(getParisTeamStructure("Honneur")).toEqual({
      groups: 3,
      playersPerGroup: 3,
      totalPlayers: 9,
    });
    expect(getParisTeamStructure("Promo Honneur")).toEqual({
      groups: 2,
      playersPerGroup: 3,
      totalPlayers: 6,
    });
    expect(getParisTeamStructure("L08_Promo Honneur Poule 3")).toEqual({
      groups: 2,
      playersPerGroup: 3,
      totalPlayers: 6,
    });
    expect(getParisTeamStructure("1ere Division")).toEqual({
      groups: 1,
      playersPerGroup: 3,
      totalPlayers: 3,
    });
    expect(getParisTeamStructure("Division 1")).toEqual({
      groups: 1,
      playersPerGroup: 3,
      totalPlayers: 3,
    });
    expect(getParisTeamStructure("2eme Division")).toEqual({
      groups: 1,
      playersPerGroup: 3,
      totalPlayers: 3,
    });
    expect(getParisTeamStructure("Autre")).toBeNull();
  });

  it("lists every illegally burned player in the team composition error", () => {
    const eddy = createPlayer({
      id: "eddy",
      firstName: "Eddy",
      name: "NAPOLEONI",
      highestMasculineTeamNumberByPhase: { aller: 9 },
      points: 1069,
    });
    const stephane = createPlayer({
      id: "stephane",
      firstName: "Stephane",
      name: "COMTE",
      highestMasculineTeamNumberByPhase: { aller: 18 },
      points: 960,
    });
    const david = createPlayer({
      id: "david",
      firstName: "David",
      name: "PHENGTHONG",
      highestMasculineTeamNumberByPhase: { aller: 18 },
      points: 906,
    });
    const theo = createPlayer({
      id: "theo",
      firstName: "Theo",
      name: "BERNARD",
      highestMasculineTeamNumberByPhase: { aller: 8 },
      points: 875,
    });
    const equipe = createEquipe("t18", "SQY PING 18 - Phase 1");

    const result = validateTeamCompositionState({
      teamId: "t18",
      players: [eddy, stephane, david, theo],
      equipes: [equipe],
      compositions: {
        t18: ["eddy", "stephane", "david", "theo"],
      },
      selectedPhase: "aller",
      selectedJournee: 6,
      championshipType: "masculin",
      maxPlayersPerTeam: 4,
    });

    expect(result.valid).toBe(false);
    expect(result.offendingPlayerIds).toEqual(["eddy", "theo"]);
    expect(result.reason).toContain("Eddy NAPOLEONI (autorisé éq. 9)");
    expect(result.reason).toContain("Theo BERNARD (autorisé éq. 8)");
    expect(result.reason).not.toContain("Stephane COMTE");
    expect(result.reason).not.toContain("David PHENGTHONG");
  });

  it("flags illegal burnout even when the daily composition is incomplete", () => {
    const timeo = createPlayer({
      id: "7889117",
      firstName: "Timeo",
      name: "LIGNOUX",
      highestMasculineTeamNumberByPhase: { aller: 7 },
      points: 1063,
    });
    const teammate = createPlayer({
      id: "other",
      firstName: "Other",
      name: "PLAYER",
      points: 900,
    });
    const equipe = createEquipe("t8", "SQY PING 8 - Phase 1");

    const result = validateTeamCompositionState({
      teamId: "t8",
      players: [timeo, teammate],
      equipes: [equipe],
      compositions: {
        t8: ["7889117", "other"],
      },
      selectedPhase: "aller",
      selectedJournee: 6,
      championshipType: "masculin",
      maxPlayersPerTeam: 4,
    });

    expect(result.valid).toBe(false);
    expect(result.offendingPlayerIds).toEqual(["7889117"]);
    expect(result.reason).toContain("Timeo LIGNOUX (autorisé éq. 7)");
    expect(result.reason).toContain("équipe actuelle 8");
  });
});
