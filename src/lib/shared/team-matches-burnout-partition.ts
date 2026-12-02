import {
  classifyClubChampionshipEpreuve,
  type EpreuveType,
} from "@/lib/shared/epreuve-utils";
import {
  filterToCurrentEpreuveGeneration,
  resolveEpreuveGenerationState,
} from "@/lib/shared/epreuve-generation";
import type { MatchData } from "@/lib/shared/team-matches-sync-types";

/** licence → phase → teamNumber → count */
export type MatchCountByPlayerPhaseTeam = Map<
  string,
  Map<string, Map<number, number>>
>;

export type MatchChampionshipBucket = "championnat_equipes" | "championnat_paris";

export function classifyMatchChampionship(
  match: Pick<MatchData, "idEpreuve" | "epreuve">
): EpreuveType | null {
  return classifyClubChampionshipEpreuve({
    idEpreuve: match.idEpreuve,
    epreuve: match.epreuve,
    libelleEpreuve: match.epreuve,
  });
}

export function isMatchScorePlayed(score: string | undefined): boolean {
  if (!score) return false;
  const scoreParts = score.split("-");
  if (scoreParts.length !== 2) return false;
  const scoreA = parseInt(scoreParts[0], 10);
  const scoreB = parseInt(scoreParts[1], 10);
  if (Number.isNaN(scoreA) || Number.isNaN(scoreB)) return false;
  return scoreA > 0 || scoreB > 0;
}

/** Ne garde que la génération d'épreuve courante (ex. drop 15954 si 18368 présent). */
export function filterMatchesToCurrentEpreuveGeneration(
  matches: MatchData[]
): MatchData[] {
  return filterToCurrentEpreuveGeneration(matches, (match) =>
    resolveEpreuveGenerationState({
      idEpreuve: match.idEpreuve,
      epreuve: match.epreuve,
      libelleEpreuve: match.epreuve,
    })
  );
}

export function partitionMatchesByChampionship(matches: MatchData[]): {
  equipes: MatchData[];
  paris: MatchData[];
} {
  const equipes: MatchData[] = [];
  const paris: MatchData[] = [];
  for (const match of filterMatchesToCurrentEpreuveGeneration(matches)) {
    const kind = classifyMatchChampionship(match);
    if (kind === "championnat_paris") {
      paris.push(match);
    } else if (kind === "championnat_equipes") {
      equipes.push(match);
    }
  }
  return { equipes, paris };
}

function ensureTeamCount(
  map: MatchCountByPlayerPhaseTeam,
  licence: string,
  phase: string,
  teamNumber: number
): void {
  if (!map.has(licence)) {
    map.set(licence, new Map());
  }
  const phaseMap = map.get(licence)!;
  if (!phaseMap.has(phase)) {
    phaseMap.set(phase, new Map());
  }
  const teamMap = phaseMap.get(phase)!;
  teamMap.set(teamNumber, (teamMap.get(teamNumber) || 0) + 1);
}

export function accumulatePlayedMatchCounts(
  matches: MatchData[],
  listLicensedPlayers: (match: MatchData) => Array<{ licence?: string }>
): MatchCountByPlayerPhaseTeam {
  const map: MatchCountByPlayerPhaseTeam = new Map();
  for (const match of matches) {
    if (!isMatchScorePlayed(match.score)) {
      continue;
    }
    const phase = match.phase || "aller";
    const teamNumber = match.teamNumber;
    if (!Number.isFinite(teamNumber) || teamNumber <= 0) {
      continue;
    }
    for (const joueur of listLicensedPlayers(match)) {
      const playerLicence = joueur.licence?.trim();
      if (!playerLicence) {
        continue;
      }
      ensureTeamCount(map, playerLicence, phase, teamNumber);
    }
  }
  return map;
}

export function accumulateEquipesMatchCountsByGender(
  matches: MatchData[],
  listLicensedPlayers: (match: MatchData) => Array<{ licence?: string }>
): {
  masculin: MatchCountByPlayerPhaseTeam;
  feminin: MatchCountByPlayerPhaseTeam;
} {
  const masculinMatches: MatchData[] = [];
  const femininMatches: MatchData[] = [];
  for (const match of matches) {
    if (match.isFemale) {
      femininMatches.push(match);
    } else {
      masculinMatches.push(match);
    }
  }
  return {
    masculin: accumulatePlayedMatchCounts(masculinMatches, listLicensedPlayers),
    feminin: accumulatePlayedMatchCounts(femininMatches, listLicensedPlayers),
  };
}

/**
 * Règle France : équipe du 2ᵉ match (matchs triés par n° d'équipe croissant).
 * Règle Paris (Article 12) : brûlé dès qu'une équipe inférieure a ≥ 3 matchs ;
 * on retient la première équipe (n° le plus bas) où cette condition est vraie.
 */
export function computeBurnedTeamFromCounts(
  matchesByTeam: Map<number, number> | Record<string | number, number>,
  options: { paris: boolean }
): number | null {
  const matchesByTeamInPhase = new Map<number, number>();
  if (matchesByTeam instanceof Map) {
    for (const [teamNumber, count] of matchesByTeam) {
      matchesByTeamInPhase.set(teamNumber, count);
    }
  } else {
    for (const [teamNumber, count] of Object.entries(matchesByTeam)) {
      matchesByTeamInPhase.set(Number(teamNumber), count);
    }
  }

  if (options.paris) {
    const teamNumbers = Array.from(matchesByTeamInPhase.keys()).sort(
      (a, b) => a - b
    );
    for (let i = 0; i < teamNumbers.length; i++) {
      const currentTeamNumber = teamNumbers[i];
      for (let j = 0; j < i; j++) {
        const lowerTeamNumber = teamNumbers[j];
        const matchCountInLowerTeam =
          matchesByTeamInPhase.get(lowerTeamNumber) || 0;
        if (matchCountInLowerTeam >= 3) {
          return currentTeamNumber;
        }
      }
    }
    return null;
  }

  const allMatches: number[] = [];
  for (const [teamNumber, matchCount] of matchesByTeamInPhase) {
    for (let i = 0; i < matchCount; i++) {
      allMatches.push(teamNumber);
    }
  }
  allMatches.sort((a, b) => a - b);
  return allMatches.length >= 2 ? allMatches[1] : null;
}
