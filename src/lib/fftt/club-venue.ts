export const DEFAULT_SQY_CLUB_CODE = "08781477";

const CLUB_NUMBER_PATTERN = /^\d{8}$/;

export interface ClubVenue {
  clubNumber: string;
  clubName: string;
  venueName: string | null;
  addressLines: string[];
  postalCode: string | null;
  city: string | null;
  latitude: number | null;
  longitude: number | null;
  address: string;
}

export interface ClubVenueSource {
  numero?: string | null;
  nom?: string | null;
  nomSalle?: string | null;
  adresseSalle1?: string | null;
  adresseSalle2?: string | null;
  adresseSalle3?: string | null;
  codePostaleSalle?: string | null;
  villeSalle?: string | null;
  latitude?: number | null;
  longitude?: number | null;
}

function cleanPart(value: string | null | undefined): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.replace(/\s+/g, " ").trim();
  return trimmed.length > 0 ? trimmed : null;
}

export function isFfttClubNumber(value: string | null | undefined): value is string {
  return typeof value === "string" && CLUB_NUMBER_PATTERN.test(value);
}

export function extractClubNumbersFromLien(lien: string | null | undefined): {
  club1: string | null;
  club2: string | null;
} {
  if (!lien) {
    return { club1: null, club2: null };
  }
  const club1 = lien.match(/clubnum_1=([^&]*)/)?.[1] ?? "";
  const club2 = lien.match(/clubnum_2=([^&]*)/)?.[1] ?? "";
  return {
    club1: isFfttClubNumber(club1) ? club1 : null,
    club2: isFfttClubNumber(club2) ? club2 : null,
  };
}

/**
 * Numéro du club adverse, indépendant de l'ordre clubnum_1 / clubnum_2
 * (la FFTT inverse parfois ces paramètres).
 */
export function extractOpponentClubNumber(
  lien: string | null | undefined,
  sqyClubCode: string = DEFAULT_SQY_CLUB_CODE
): string | null {
  const { club1, club2 } = extractClubNumbersFromLien(lien);
  const opponent = [club1, club2].find(
    (clubNumber) => clubNumber && clubNumber !== sqyClubCode
  );
  return opponent ?? null;
}

export function formatClubVenueAddress(source: ClubVenueSource): string {
  const cityLine = [cleanPart(source.codePostaleSalle), cleanPart(source.villeSalle)]
    .filter(Boolean)
    .join(" ");
  return [
    cleanPart(source.nomSalle),
    cleanPart(source.adresseSalle1),
    cleanPart(source.adresseSalle2),
    cleanPart(source.adresseSalle3),
    cityLine || null,
  ]
    .filter((part): part is string => Boolean(part))
    .join(", ");
}

export function toClubVenue(
  clubNumber: string,
  source: ClubVenueSource
): ClubVenue | null {
  const address = formatClubVenueAddress(source);
  if (!address) {
    return null;
  }
  const latitude =
    typeof source.latitude === "number" && Number.isFinite(source.latitude)
      ? source.latitude
      : null;
  const longitude =
    typeof source.longitude === "number" && Number.isFinite(source.longitude)
      ? source.longitude
      : null;
  const addressLines = [
    cleanPart(source.adresseSalle1),
    cleanPart(source.adresseSalle2),
    cleanPart(source.adresseSalle3),
  ].filter((part): part is string => Boolean(part));

  return {
    clubNumber,
    clubName: cleanPart(source.nom) ?? "",
    venueName: cleanPart(source.nomSalle),
    addressLines,
    postalCode: cleanPart(source.codePostaleSalle),
    city: cleanPart(source.villeSalle),
    latitude,
    longitude,
    address,
  };
}

export function appendAwayVenueToDiscordMessage(
  message: string,
  venue: Pick<ClubVenue, "address"> | null,
  itineraryUrl?: string | null
): string {
  if (!message || !venue?.address) {
    return message;
  }
  const venueLines = [venue.address];
  if (itineraryUrl) {
    venueLines.push(`Itinéraire : ${itineraryUrl}`);
  }
  const lines = message.split("\n");
  const awayIndex = lines.findIndex((line) => /\bExtérieur\b/.test(line));
  if (awayIndex === -1) {
    return [...lines, ...venueLines].join("\n");
  }
  return [
    ...lines.slice(0, awayIndex + 1),
    ...venueLines,
    ...lines.slice(awayIndex + 1),
  ].join("\n");
}
