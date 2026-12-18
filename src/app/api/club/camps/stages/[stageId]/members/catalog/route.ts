export const runtime = "nodejs";

import { jsonNoStore } from "@/lib/http/cache-headers";
import { requireCampEnrollmentEditor } from "@/lib/camps/api-auth";
import { listMemberCatalogForCamp } from "@/lib/camps/member-catalog";
import { getStage } from "@/lib/camps/store";

type Params = { params: Promise<{ stageId: string }> };

export async function GET(_req: Request, { params }: Params) {
  const auth = await requireCampEnrollmentEditor();
  if (!auth.ok) return auth.response;
  const { stageId } = await params;

  try {
    const stage = await getStage(auth.session.db, stageId);
    if (!stage) {
      return jsonNoStore({ error: "Stage introuvable" }, { status: 404 });
    }
    const members = await listMemberCatalogForCamp(auth.session.db, stageId);
    return jsonNoStore({ members });
  } catch (error) {
    console.error("[camps] member catalog", error);
    return jsonNoStore(
      { error: "Impossible de charger le catalogue adhérents" },
      { status: 500 }
    );
  }
}
