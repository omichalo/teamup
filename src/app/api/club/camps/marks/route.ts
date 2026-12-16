export const runtime = "nodejs";

import { validateOrigin } from "@/lib/auth/csrf-utils";
import { AUDIT_ACTIONS, logAuditAction } from "@/lib/auth/audit-logger";
import { jsonNoStore } from "@/lib/http/cache-headers";
import {
  invalidOriginResponse,
  requireCampAttendanceOperator,
} from "@/lib/camps/api-auth";
import { campAttendanceMarkBodySchema } from "@/lib/camps/schema";
import {
  deleteCampAttendanceMark,
  upsertCampAttendanceMark,
} from "@/lib/camps/store";

export async function PUT(req: Request) {
  if (!validateOrigin(req)) return invalidOriginResponse();
  const auth = await requireCampAttendanceOperator();
  if (!auth.ok) return auth.response;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return jsonNoStore({ error: "JSON invalide" }, { status: 400 });
  }

  const parsed = campAttendanceMarkBodySchema.safeParse(body);
  if (!parsed.success) {
    return jsonNoStore(
      { error: "Données invalides", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  try {
    const mark = await upsertCampAttendanceMark(auth.session.db, {
      ...parsed.data,
      uid: auth.session.uid,
    });
    logAuditAction(AUDIT_ACTIONS.CAMP_ATTENDANCE_MARKED, auth.session.uid, {
      resource: "campAttendanceMark",
      resourceId: mark.id,
      details: { sessionId: mark.sessionId },
      success: true,
    });
    return jsonNoStore({ mark });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Impossible d'enregistrer la présence";
    const status =
      message.includes("introuvable") || message.includes("inscrit") ? 400 : 500;
    if (status === 500) console.error("[camps] mark", error);
    return jsonNoStore({ error: message }, { status });
  }
}

export async function DELETE(req: Request) {
  if (!validateOrigin(req)) return invalidOriginResponse();
  const auth = await requireCampAttendanceOperator();
  if (!auth.ok) return auth.response;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return jsonNoStore({ error: "JSON invalide" }, { status: 400 });
  }

  const parsed = campAttendanceMarkBodySchema.safeParse(body);
  if (!parsed.success) {
    return jsonNoStore(
      { error: "Données invalides", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  try {
    await deleteCampAttendanceMark(
      auth.session.db,
      parsed.data.sessionId,
      parsed.data.enrollmentId
    );
    logAuditAction(AUDIT_ACTIONS.CAMP_ATTENDANCE_UNMARKED, auth.session.uid, {
      resource: "campAttendanceMark",
      resourceId: `${parsed.data.sessionId}__${parsed.data.enrollmentId}`,
      details: { sessionId: parsed.data.sessionId },
      success: true,
    });
    return jsonNoStore({ ok: true });
  } catch (error) {
    console.error("[camps] unmark", error);
    return jsonNoStore({ error: "Impossible de retirer la présence" }, { status: 500 });
  }
}
