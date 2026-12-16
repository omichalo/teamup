export const runtime = "nodejs";

import { validateOrigin } from "@/lib/auth/csrf-utils";
import { AUDIT_ACTIONS, logAuditAction } from "@/lib/auth/audit-logger";
import { jsonNoStore } from "@/lib/http/cache-headers";
import {
  invalidOriginResponse,
  requireCampManager,
  requireCampViewer,
} from "@/lib/camps/api-auth";
import { campSessionCreateSchema } from "@/lib/camps/schema";
import { createSession, getStage, listSessionsForStage } from "@/lib/camps/store";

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
    const sessions = await listSessionsForStage(auth.session.db, stageId);
    return jsonNoStore({ sessions });
  } catch (error) {
    console.error("[camps] list sessions", error);
    return jsonNoStore({ error: "Impossible de charger les créneaux" }, { status: 500 });
  }
}

export async function POST(req: Request, { params }: Params) {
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

  const parsed = campSessionCreateSchema.safeParse(body);
  if (!parsed.success) {
    return jsonNoStore(
      { error: "Données invalides", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  try {
    const stage = await getStage(auth.session.db, stageId);
    if (!stage) {
      return jsonNoStore({ error: "Stage introuvable" }, { status: 404 });
    }
    if (parsed.data.date < stage.startDate || parsed.data.date > stage.endDate) {
      return jsonNoStore(
        { error: "La date du créneau doit être dans la période du stage" },
        { status: 400 }
      );
    }
    const session = await createSession(auth.session.db, {
      stageId,
      date: parsed.data.date,
      startMinutes: parsed.data.startMinutes,
      endMinutes: parsed.data.endMinutes,
      ...(parsed.data.label !== undefined ? { label: parsed.data.label } : {}),
      ...(parsed.data.sortOrder !== undefined
        ? { sortOrder: parsed.data.sortOrder }
        : {}),
    });
    logAuditAction(AUDIT_ACTIONS.CAMP_SESSION_CREATED, auth.session.uid, {
      resource: "campSession",
      resourceId: session.id,
      details: { stageId },
      success: true,
    });
    return jsonNoStore({ session }, { status: 201 });
  } catch (error) {
    console.error("[camps] create session", error);
    return jsonNoStore({ error: "Impossible de créer le créneau" }, { status: 500 });
  }
}
