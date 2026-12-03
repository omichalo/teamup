import {
  classifyClubChampionshipEpreuve,
  coerceEpreuveId,
  isTrackedClubChampionshipEpreuve,
  type EpreuveType,
  type FfttEpreuveRef,
} from "@/lib/shared/epreuve-utils";

/**
 * Masculin/féminin d'une même saison FFTT ont des ids proches (ex. 18368/18369).
 * Les générations N-1 sont à des milliers d'unités (ex. 15954).
 */
export const EPREUVE_GENERATION_ID_PROXIMITY = 50;

export type EpreuveGenerationState = {
  epreuveType?: EpreuveType | null | undefined;
  idEpreuve?: number | string | null | undefined;
};

/**
 * Parmi des entités déjà classées (France / Paris), ne garde que la génération
 * d'épreuve la plus récente : max(idEpreuve) par type, plus les ids dans
 * {@link EPREUVE_GENERATION_ID_PROXIMITY}.
 *
 * Sans id numérique dans un groupe, on conserve tout le groupe (classification
 * par libellé seule).
 */
export function filterToCurrentEpreuveGeneration<T>(
  entities: readonly T[],
  getState: (entity: T) => EpreuveGenerationState
): T[] {
  const byType = new Map<EpreuveType, T[]>();
  for (const entity of entities) {
    const state = getState(entity);
    const type = state.epreuveType;
    if (!type) {
      continue;
    }
    const list = byType.get(type) ?? [];
    list.push(entity);
    byType.set(type, list);
  }

  if (byType.size === 0) {
    return [...entities];
  }

  const kept: T[] = [];
  for (const group of byType.values()) {
    const ids = group
      .map((entity) => coerceEpreuveId(getState(entity).idEpreuve))
      .filter((id): id is number => id != null);
    if (ids.length === 0) {
      kept.push(...group);
      continue;
    }
    const maxId = Math.max(...ids);
    for (const entity of group) {
      const id = coerceEpreuveId(getState(entity).idEpreuve);
      if (id == null || maxId - id <= EPREUVE_GENERATION_ID_PROXIMITY) {
        kept.push(entity);
      }
    }
  }
  return kept;
}

export function resolveEpreuveGenerationState(
  ref: FfttEpreuveRef
): EpreuveGenerationState {
  return {
    epreuveType: classifyClubChampionshipEpreuve(ref),
    idEpreuve: ref.idEpreuve,
  };
}

/** Équipes FFTT trackées, limitées à la génération d'épreuve courante. */
export function filterTrackedClubEquipesToCurrentGeneration<
  T extends FfttEpreuveRef,
>(equipes: readonly T[]): T[] {
  return filterToCurrentEpreuveGeneration(
    equipes.filter((equipe) => isTrackedClubChampionshipEpreuve(equipe)),
    (equipe) => resolveEpreuveGenerationState(equipe)
  );
}

/** True si deux ids FFTT appartiennent à la même génération (ex. 18368/18369). */
export function isSameEpreuveGeneration(
  a: number | string | null | undefined,
  b: number | string | null | undefined
): boolean {
  const idA = coerceEpreuveId(a);
  const idB = coerceEpreuveId(b);
  if (idA == null || idB == null) {
    return idA == null && idB == null;
  }
  return Math.abs(idA - idB) <= EPREUVE_GENERATION_ID_PROXIMITY;
}
