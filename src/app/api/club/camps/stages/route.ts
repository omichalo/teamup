export const runtime = "nodejs";

import { validateOrigin } from "@/lib/auth/csrf-utils";
import { AUDIT_ACTIONS, logAuditAction } from "@/lib/auth/audit-logger";
import { jsonNoStore } from "@/lib/http/cache-headers";
import {
  invalidOriginResponse,
  requireCampManager,
  requireCampViewer,
} from "@/lib/camps/api-auth";
import { campStageCreateSchema } from "@/lib/camps/schema";
import { createStage, listStages } from "@/lib/camps/store";

export async function GET() {
  const auth = await requireCampViewer();
  if (!auth.ok) return auth.response;

  try {
    const stages = await listStages(auth.session.db);
    return jsonNoStore({ stages });
  } catch (error) {
    console.error("[camps] list stages", error);
    return jsonNoStore({ error: "Impossible de charger les stages" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  if (!validateOrigin(req)) return invalidOriginResponse();
  const auth = await requireCampManager();
  if (!auth.ok) return auth.response;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return jsonNoStore({ error: "JSON invalide" }, { status: 400 });
  }

  const parsed = campStageCreateSchema.safeParse(body);
  if (!parsed.success) {
    return jsonNoStore(
      { error: "Données invalides", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  try {
    const stage = await createStage(auth.session.db, {
      title: parsed.data.title,
      startDate: parsed.data.startDate,
      endDate: parsed.data.endDate,
      ...(parsed.data.status !== undefined ? { status: parsed.data.status } : {}),
      ...(parsed.data.notes !== undefined ? { notes: parsed.data.notes } : {}),
      uid: auth.session.uid,
    });
    logAuditAction(AUDIT_ACTIONS.CAMP_STAGE_CREATED, auth.session.uid, {
      resource: "campStage",
      resourceId: stage.id,
      details: { title: stage.title },
      success: true,
    });
    return jsonNoStore({ stage }, { status: 201 });
  } catch (error) {
    console.error("[camps] create stage", error);
    return jsonNoStore({ error: "Impossible de créer le stage" }, { status: 500 });
  }
}
