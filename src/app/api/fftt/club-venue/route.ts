import { jsonNoStore } from "@/lib/http/cache-headers";
import { withAuth } from "@/lib/auth/api-utils";
import { USER_ROLES } from "@/lib/auth/roles";
import { isFfttClubNumber } from "@/lib/fftt/club-venue";
import { fetchClubVenue } from "@/lib/fftt/fetch-club-venue";

export const runtime = "nodejs";

/**
 * GET /api/fftt/club-venue?club=11820008
 * Adresse du gymnase déclaré par un club FFTT.
 * Réservé aux coachs et admins.
 */
export const GET = withAuth(async (req: Request) => {
  try {
    const club = new URL(req.url).searchParams.get("club")?.trim() ?? "";
    if (!isFfttClubNumber(club)) {
      return jsonNoStore({ error: "Numéro de club FFTT invalide" }, { status: 400 });
    }

    const venue = await fetchClubVenue(club);
    if (!venue) {
      return jsonNoStore(
        { error: "Adresse de gymnase introuvable pour ce club" },
        { status: 404 }
      );
    }

    return jsonNoStore({ venue }, { status: 200 });
  } catch (error) {
    console.error("[api/fftt/club-venue]", error);
    return jsonNoStore(
      { error: "Impossible de charger l'adresse du gymnase pour le moment" },
      { status: 500 }
    );
  }
}, [USER_ROLES.ADMIN, USER_ROLES.COACH]);
