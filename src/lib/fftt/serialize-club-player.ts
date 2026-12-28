import type { Player } from "@/types";

function toDate(value: unknown): Date {
  if (value && typeof value === "object" && "toDate" in value) {
    return (value as { toDate: () => Date }).toDate();
  }
  return value instanceof Date ? value : new Date();
}

function asString(value: unknown): string | undefined {
  return typeof value === "string" && value.trim() !== "" ? value : undefined;
}

function asNumber(value: unknown): number | undefined {
  return typeof value === "number" && Number.isFinite(value)
    ? value
    : undefined;
}

function asBoolean(value: unknown): boolean {
  return value === true;
}

/** Fiche club pour coach/admin, sans date/lieu de naissance ni mentions Discord. */
export function serializeClubPlayer(
  id: string,
  data: Record<string, unknown>,
): Player {
  const firstName = asString(data.firstName) ?? asString(data.prenom) ?? "";
  const lastName = asString(data.lastName) ?? asString(data.nom) ?? "";
  const teamNumber = asNumber(data.teamNumber);
  const player: Player = {
    id,
    ffttId:
      asString(data.ffttId) ??
      asString(data.licence) ??
      asString(data.license) ??
      id,
    firstName,
    lastName,
    points: asNumber(data.points) ?? asNumber(data.pointsLicence) ?? 0,
    ranking:
      asNumber(data.ranking) ??
      asNumber(data.classement) ??
      asNumber(data.place) ??
      0,
    isForeign: asBoolean(data.isForeign) || data.nationality === "ETR",
    isTransferred: asBoolean(data.isTransferred),
    isFemale:
      asBoolean(data.isFemale) || data.isHomme === false || data.gender === "F",
    createdAt: toDate(data.createdAt),
    updatedAt: toDate(data.updatedAt),
  };
  if (teamNumber != null) {
    player.teamNumber = teamNumber;
  }
  return player;
}

export function playerBelongsToClub(
  data: Record<string, unknown>,
  clubCode: string,
): boolean {
  const numClub = asString(data.numClub);
  if (!numClub) {
    return data.listedInClub !== false;
  }
  return numClub === clubCode;
}
