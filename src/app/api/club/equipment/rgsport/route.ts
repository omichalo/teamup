export const runtime = "nodejs";

import { checkRateLimit } from "@/lib/auth/rate-limit";
import { jsonNoStore } from "@/lib/http/cache-headers";
import { requireEquipmentStaff } from "@/lib/equipment/api-auth";
import {
  fetchRgSportProductHint,
  loadRgSportIndex,
  searchRgSportIndex,
} from "@/lib/equipment/rgsport-lookup";

export async function GET(req: Request) {
  const auth = await requireEquipmentStaff("catalog");
  if (!auth.ok) return auth.response;
  const rate = checkRateLimit(`equipment-rgsport:${auth.session.uid}`, 80, 15 * 60 * 1000);
  if (!rate.allowed) {
    return jsonNoStore({ error: "Trop de recherches RG Sport" }, { status: 429 });
  }
  const url = new URL(req.url);
  const q = url.searchParams.get("q") ?? "";
  const id = url.searchParams.get("id");
  try {
    if (id) {
      const hint = await fetchRgSportProductHint(auth.session.db, id);
      if (!hint) {
        return jsonNoStore({ error: "Fiche introuvable" }, { status: 404 });
      }
      return jsonNoStore({ hint });
    }
    const index = await loadRgSportIndex(auth.session.db);
    return jsonNoStore({ results: searchRgSportIndex(index, q) });
  } catch (error) {
    console.error("[equipment] rgsport", error);
    return jsonNoStore(
      { error: "Aide RG Sport indisponible pour le moment" },
      { status: 502 }
    );
  }
}
