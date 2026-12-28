export const runtime = "nodejs";

import { jsonNoStore } from "@/lib/http/cache-headers";
import { getFirestoreAdmin } from "@/lib/firebase-admin";
import { withAuth } from "@/lib/auth/api-utils";
import { USER_ROLES } from "@/lib/auth/roles";
import {
  playerBelongsToClub,
  serializeClubPlayer,
} from "@/lib/fftt/serialize-club-player";
import type { Player } from "@/types";

export const GET = withAuth(
  async (req: Request) => {
    try {
      const clubCode = new URL(req.url).searchParams.get("clubCode");
      if (!clubCode)
        return jsonNoStore({ error: "Club code required" }, { status: 400 });
      const snap = await getFirestoreAdmin().collection("players").get();
      const players: Player[] = snap.docs
        .filter((doc) =>
          playerBelongsToClub(doc.data() as Record<string, unknown>, clubCode),
        )
        .map((doc) =>
          serializeClubPlayer(doc.id, doc.data() as Record<string, unknown>),
        )
        .sort((a, b) => (b.points ?? 0) - (a.points ?? 0));
      return jsonNoStore({ players, total: players.length, clubCode });
    } catch {
      return jsonNoStore({ error: "Failed to fetch players" }, { status: 500 });
    }
  },
  [USER_ROLES.ADMIN, USER_ROLES.COACH],
);
