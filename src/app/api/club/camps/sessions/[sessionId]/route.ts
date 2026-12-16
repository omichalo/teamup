export const runtime = "nodejs";

import { validateOrigin } from "@/lib/auth/csrf-utils";
import { AUDIT_ACTIONS, logAuditAction } from "@/lib/auth/audit-logger";
import { jsonNoStore } from "@/lib/http/cache-headers";
import {
  invalidOriginResponse,
  requireCampManager,
  requireCampViewer,
} from "@/lib/camps/api-auth";
import { campSessionPatchSchema } from "@/lib/camps/schema";
import {
  deleteSession,
  getSession,
  getStage,
  updateSession,
} from "@/lib/camps/store";

type Params = { params: Promise<{ sessionId: string }> };

export async function GET(_req: Request, { params }: Params) {
  const auth = await requireCampViewer();
  if (!auth.ok) return auth.response;
  const { sessionId } = await params;

  try {
    const session = await getSession(auth.session.db, sessionId);
    if (!session) {
      return jsonNoStore({ error: "Créneau introuvable" }, { status: 404 });
    }
    return jsonNoStore({ session });
  } catch (error) {
    console.error("[camps] get session", error);
    return jsonNoStore({ error: "Impossible de charger le créneau" }, { status: 500 });
  }
}

export async function PATCH(req: Request, { params }: Params) {
  if (!validateOrigin(req)) return invalidOriginResponse();
  const auth = await requireCampManager();
  if (!auth.ok) return auth.response;
  const { sessionId } = await params;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return jsonNoStore({ error: "JSON invalide" }, { status: 400 });
  }

  const parsed = campSessionPatchSchema.safeParse(body);
  if (!parsed.success) {
    return jsonNoStore(
      { error: "Données invalides", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  try {
    const existing = await getSession(auth.session.db, sessionId);
    if (!existing) {
      return jsonNoStore({ error: "Créneau introuvable" }, { status: 404 });
    }
    const stage = await getStage(auth.session.db, existing.stageId);
    if (!stage) {
      return jsonNoStore({ error: "Stage introuvable" }, { status: 404 });
    }
    const nextDate = parsed.data.date ?? existing.date;
    if (nextDate < stage.startDate || nextDate > stage.endDate) {
      return jsonNoStore(
        { error: "La date du créneau doit être dans la période du stage" },
        { status: 400 }
      );
    }
    const startMinutes = parsed.data.startMinutes ?? existing.startMinutes;
    const endMinutes = parsed.data.endMinutes ?? existing.endMinutes;
    if (endMinutes <= startMinutes) {
      return jsonNoStore(
        { error: "L'heure de fin doit être après l'heure de début" },
        { status: 400 }
      );
    }

    const patch = {
      ...(parsed.data.date !== undefined ? { date: parsed.data.date } : {}),
      ...(parsed.data.startMinutes !== undefined
        ? { startMinutes: parsed.data.startMinutes }
        : {}),
      ...(parsed.data.endMinutes !== undefined
        ? { endMinutes: parsed.data.endMinutes }
        : {}),
      ...(parsed.data.label !== undefined ? { label: parsed.data.label } : {}),
      ...(parsed.data.sortOrder !== undefined
        ? { sortOrder: parsed.data.sortOrder }
        : {}),
    };
    const session = await updateSession(auth.session.db, sessionId, patch);
    logAuditAction(AUDIT_ACTIONS.CAMP_SESSION_UPDATED, auth.session.uid, {
      resource: "campSession",
      resourceId: sessionId,
      success: true,
    });
    return jsonNoStore({ session });
  } catch (error) {
    console.error("[camps] patch session", error);
    return jsonNoStore({ error: "Impossible de mettre à jour le créneau" }, { status: 500 });
  }
}

export async function DELETE(req: Request, { params }: Params) {
  if (!validateOrigin(req)) return invalidOriginResponse();
  const auth = await requireCampManager();
  if (!auth.ok) return auth.response;
  const { sessionId } = await params;

  try {
    const ok = await deleteSession(auth.session.db, sessionId);
    if (!ok) {
      return jsonNoStore({ error: "Créneau introuvable" }, { status: 404 });
    }
    logAuditAction(AUDIT_ACTIONS.CAMP_SESSION_DELETED, auth.session.uid, {
      resource: "campSession",
      resourceId: sessionId,
      success: true,
    });
    return jsonNoStore({ ok: true });
  } catch (error) {
    console.error("[camps] delete session", error);
    return jsonNoStore({ error: "Impossible de supprimer le créneau" }, { status: 500 });
  }
}
