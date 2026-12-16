export const runtime = "nodejs";

import { jsonNoStore } from "@/lib/http/cache-headers";
import { requireCampViewer } from "@/lib/camps/api-auth";
import { buildSessionRoster } from "@/lib/camps/store";

type Params = { params: Promise<{ sessionId: string }> };

export async function GET(_req: Request, { params }: Params) {
  const auth = await requireCampViewer();
  if (!auth.ok) return auth.response;
  const { sessionId } = await params;

  try {
    const roster = await buildSessionRoster(auth.session.db, sessionId);
    return jsonNoStore(roster);
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Impossible de charger l'effectif";
    const status = message.includes("introuvable") ? 404 : 500;
    if (status === 500) console.error("[camps] roster", error);
    return jsonNoStore({ error: message }, { status });
  }
}
