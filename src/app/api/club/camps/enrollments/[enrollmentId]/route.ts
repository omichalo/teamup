export const runtime = "nodejs";

import { validateOrigin } from "@/lib/auth/csrf-utils";
import { AUDIT_ACTIONS, logAuditAction } from "@/lib/auth/audit-logger";
import { jsonNoStore } from "@/lib/http/cache-headers";
import {
  invalidOriginResponse,
  requireCampEnrollmentEditor,
  requireCampViewer,
} from "@/lib/camps/api-auth";
import { summarizeZodFlatten } from "@/lib/camps/format-validation-errors";
import { campEnrollmentPatchSchema } from "@/lib/camps/schema";
import { getEnrollment, updateEnrollment } from "@/lib/camps/store";

type Params = { params: Promise<{ enrollmentId: string }> };

export async function GET(_req: Request, { params }: Params) {
  const auth = await requireCampViewer();
  if (!auth.ok) return auth.response;
  const { enrollmentId } = await params;

  try {
    const enrollment = await getEnrollment(auth.session.db, enrollmentId);
    if (!enrollment) {
      return jsonNoStore({ error: "Inscription introuvable" }, { status: 404 });
    }
    return jsonNoStore({ enrollment });
  } catch (error) {
    console.error("[camps] get enrollment", error);
    return jsonNoStore({ error: "Impossible de charger l'inscription" }, { status: 500 });
  }
}

export async function PATCH(req: Request, { params }: Params) {
  if (!validateOrigin(req)) return invalidOriginResponse();
  const auth = await requireCampEnrollmentEditor();
  if (!auth.ok) return auth.response;
  const { enrollmentId } = await params;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return jsonNoStore({ error: "JSON invalide" }, { status: 400 });
  }

  const parsed = campEnrollmentPatchSchema.safeParse(body);
  if (!parsed.success) {
    const details = {
      ...parsed.error.flatten(),
      issues: parsed.error.issues.map((issue) => ({
        path: issue.path,
        message: issue.message,
      })),
    };
    return jsonNoStore(
      {
        error: summarizeZodFlatten(details, "Données invalides"),
        details,
      },
      { status: 400 }
    );
  }

  try {
    const patch = {
      ...(parsed.data.person !== undefined ? { person: parsed.data.person } : {}),
      ...(parsed.data.selectAllSessions !== undefined
        ? { selectAllSessions: parsed.data.selectAllSessions }
        : {}),
      ...(parsed.data.sessionIds !== undefined
        ? { sessionIds: parsed.data.sessionIds }
        : {}),
      ...(parsed.data.status !== undefined ? { status: parsed.data.status } : {}),
    };
    const enrollment = await updateEnrollment(
      auth.session.db,
      enrollmentId,
      patch,
      auth.session.uid
    );
    if (!enrollment) {
      return jsonNoStore({ error: "Inscription introuvable" }, { status: 404 });
    }
    logAuditAction(AUDIT_ACTIONS.CAMP_ENROLLMENT_UPDATED, auth.session.uid, {
      resource: "campEnrollment",
      resourceId: enrollmentId,
      success: true,
    });
    return jsonNoStore({ enrollment });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Impossible de mettre à jour l'inscription";
    const status = message.includes("créneau") ? 400 : 500;
    if (status === 500) console.error("[camps] patch enrollment", error);
    return jsonNoStore({ error: message }, { status });
  }
}
