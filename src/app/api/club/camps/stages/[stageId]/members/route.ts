export const runtime = "nodejs";

import { jsonNoStore } from "@/lib/http/cache-headers";
import { requireCampEnrollmentEditor } from "@/lib/camps/api-auth";
import { campMemberSearchQuerySchema } from "@/lib/camps/schema";
import { searchMembersForCamp } from "@/lib/camps/search-members";
import { getStage } from "@/lib/camps/store";

type Params = { params: Promise<{ stageId: string }> };

export async function GET(req: Request, { params }: Params) {
  const auth = await requireCampEnrollmentEditor();
  if (!auth.ok) return auth.response;
  const { stageId } = await params;

  const q = new URL(req.url).searchParams.get("q") ?? "";
  const parsed = campMemberSearchQuerySchema.safeParse({ q });
  if (!parsed.success) {
    return jsonNoStore(
      { error: "Paramètres invalides", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  try {
    const stage = await getStage(auth.session.db, stageId);
    if (!stage) {
      return jsonNoStore({ error: "Stage introuvable" }, { status: 404 });
    }
    const members = await searchMembersForCamp(
      auth.session.db,
      stageId,
      parsed.data.q
    );
    return jsonNoStore({ members });
  } catch (error) {
    console.error("[camps] search members", error);
    return jsonNoStore({ error: "Impossible de rechercher les adhérents" }, { status: 500 });
  }
}
