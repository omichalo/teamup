import { createInitializedFFTTApi } from "@/lib/fftt/resolve-equipe-by-team-id";
import {
  isFfttClubNumber,
  toClubVenue,
  type ClubVenue,
} from "@/lib/fftt/club-venue";

const CACHE_TTL_MS = 12 * 60 * 60 * 1000;

type CacheEntry = {
  expiresAt: number;
  venue: ClubVenue | null;
};

const venueCache = new Map<string, CacheEntry>();

export async function fetchClubVenue(clubNumber: string): Promise<ClubVenue | null> {
  if (!isFfttClubNumber(clubNumber)) {
    return null;
  }

  const cached = venueCache.get(clubNumber);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.venue;
  }

  const api = await createInitializedFFTTApi();
  const details = await api.getClubDetails(clubNumber);
  const venue = toClubVenue(clubNumber, {
    numero: details.numero,
    nom: details.nom,
    nomSalle: details.nomSalle,
    adresseSalle1: details.adresseSalle1,
    adresseSalle2: details.adresseSalle2,
    adresseSalle3: details.adresseSalle3,
    codePostaleSalle: details.codePostaleSalle,
    villeSalle: details.villeSalle,
    latitude: details.latitude,
    longitude: details.longitude,
  });

  venueCache.set(clubNumber, {
    expiresAt: Date.now() + CACHE_TTL_MS,
    venue,
  });
  return venue;
}
