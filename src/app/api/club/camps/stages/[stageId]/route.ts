export const runtime = "nodejs";

import { validateOrigin } from "@/lib/auth/csrf-utils";
import { AUDIT_ACTIONS, logAuditAction } from "@/lib/auth/audit-logger";
import { jsonNoStore } from "@/lib/http/cache-headers";
import {
  invalidOriginResponse,
  requireCampManager,
  requireCampViewer,
} from "@/lib/camps/api-auth";
import { campStagePatchSchema } from "@/lib/camps/schema";
import {
  deleteStage,
  getStage,
  listEnrollmentsForStage,
  listSessionsForStage,
  updateStage,
} from "@/lib/camps/store";

type Params = { params: Promise<{ stageId: string }> };

export async function GET(_req: Request, { params }: Params) {
  const auth = await requireCampViewer();
  if (!auth.ok) return auth.response;
  const { stageId } = await params;

  try {
    const stage = await getStage(auth.session.db, stageId);
    if (!stage) {
      return jsonNoStore({ error: "Stage introuvable" }, { status: 404 });
    }
    const [sessions, enrollments] = await Promise.all([
      listSessionsForStage(auth.session.db, stageId),
      listEnrollmentsForStage(auth.session.db, stageId, { includeCancelled: true }),
    ]);
    return jsonNoStore({ stage, sessions, enrollments });
  } catch (error) {
    console.error("[camps] get stage", error);
    return jsonNoStore({ error: "Impossible de charger le stage" }, { status: 500 });
  }
}

export async function PATCH(req: Request, { params }: Params) {
  if (!validateOrigin(req)) return invalidOriginResponse();
  const auth = await requireCampManager();
  if (!auth.ok) return auth.response;
  const { stageId } = await params;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return jsonNoStore({ error: "JSON invalide" }, { status: 400 });
  }

  const parsed = campStagePatchSchema.safeParse(body);
  if (!parsed.success) {
    return jsonNoStore(
      { error: "Données invalides", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  try {
    const patch = {
      ...(parsed.data.title !== undefined ? { title: parsed.data.title } : {}),
      ...(parsed.data.startDate !== undefined
        ? { startDate: parsed.data.startDate }
        : {}),
      ...(parsed.data.endDate !== undefined ? { endDate: parsed.data.endDate } : {}),
      ...(parsed.data.status !== undefined ? { status: parsed.data.status } : {}),
      ...(parsed.data.notes !== undefined ? { notes: parsed.data.notes } : {}),
    };
    const stage = await updateStage(auth.session.db, stageId, patch, auth.session.uid);
    if (!stage) {
      return jsonNoStore({ error: "Stage introuvable" }, { status: 404 });
    }
    logAuditAction(AUDIT_ACTIONS.CAMP_STAGE_UPDATED, auth.session.uid, {
      resource: "campStage",
      resourceId: stageId,
      success: true,
    });
    return jsonNoStore({ stage });
  } catch (error) {
    console.error("[camps] patch stage", error);
    return jsonNoStore({ error: "Impossible de mettre à jour le stage" }, { status: 500 });
  }
}

export async function DELETE(req: Request, { params }: Params) {
  if (!validateOrigin(req)) return invalidOriginResponse();
  const auth = await requireCampManager();
  if (!auth.ok) return auth.response;
  const { stageId } = await params;

  try {
    const ok = await deleteStage(auth.session.db, stageId);
    if (!ok) {
      return jsonNoStore({ error: "Stage introuvable" }, { status: 404 });
    }
    logAuditAction(AUDIT_ACTIONS.CAMP_STAGE_DELETED, auth.session.uid, {
      resource: "campStage",
      resourceId: stageId,
      success: true,
    });
    return jsonNoStore({ ok: true });
  } catch (error) {
    console.error("[camps] delete stage", error);
    return jsonNoStore({ error: "Impossible de supprimer le stage" }, { status: 500 });
  }
}
