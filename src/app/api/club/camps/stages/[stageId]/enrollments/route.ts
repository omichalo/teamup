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
import { campEnrollmentCreateSchema } from "@/lib/camps/schema";
import { dispatchCampEnrollmentAdminEmail } from "@/lib/camps/dispatch-enrollment-admin-email";
import {
  createEnrollment,
  getStage,
  listEnrollmentsForStage,
} from "@/lib/camps/store";

type Params = { params: Promise<{ stageId: string }> };

export async function GET(req: Request, { params }: Params) {
  const auth = await requireCampViewer();
  if (!auth.ok) return auth.response;
  const { stageId } = await params;
  const includeCancelled =
    new URL(req.url).searchParams.get("includeCancelled") === "1";

  try {
    const stage = await getStage(auth.session.db, stageId);
    if (!stage) {
      return jsonNoStore({ error: "Stage introuvable" }, { status: 404 });
    }
    const enrollments = await listEnrollmentsForStage(auth.session.db, stageId, {
      includeCancelled,
    });
    return jsonNoStore({ enrollments });
  } catch (error) {
    console.error("[camps] list enrollments", error);
    return jsonNoStore({ error: "Impossible de charger les inscrits" }, { status: 500 });
  }
}

export async function POST(req: Request, { params }: Params) {
  if (!validateOrigin(req)) return invalidOriginResponse();
  const auth = await requireCampEnrollmentEditor();
  if (!auth.ok) return auth.response;
  const { stageId } = await params;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return jsonNoStore({ error: "JSON invalide" }, { status: 400 });
  }

  const parsed = campEnrollmentCreateSchema.safeParse(body);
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
    const stage = await getStage(auth.session.db, stageId);
    if (!stage) {
      return jsonNoStore({ error: "Stage introuvable" }, { status: 404 });
    }
    const enrollment = await createEnrollment(auth.session.db, {
      stageId,
      kind: parsed.data.kind,
      ...(parsed.data.registrationId !== undefined
        ? { registrationId: parsed.data.registrationId }
        : {}),
      ...(parsed.data.person !== undefined ? { person: parsed.data.person } : {}),
      ...(parsed.data.selectAllSessions !== undefined
        ? { selectAllSessions: parsed.data.selectAllSessions }
        : {}),
      ...(parsed.data.sessionIds !== undefined
        ? { sessionIds: parsed.data.sessionIds }
        : {}),
      uid: auth.session.uid,
    });
    logAuditAction(AUDIT_ACTIONS.CAMP_ENROLLMENT_CREATED, auth.session.uid, {
      resource: "campEnrollment",
      resourceId: enrollment.id,
      details: { stageId, kind: enrollment.kind },
      success: true,
    });
    void dispatchCampEnrollmentAdminEmail({
      db: auth.session.db,
      req,
      stage,
      enrollment,
      createdByUid: auth.session.uid,
      createdByRole: auth.session.role,
    });
    return jsonNoStore({ enrollment }, { status: 201 });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Impossible d'inscrire le participant";
    const status =
      message.includes("déjà inscrit") ||
      message.includes("créneau") ||
      message.includes("civilité") ||
      message.includes("requis") ||
      message.includes("Identité")
        ? 400
        : 500;
    if (status === 500) console.error("[camps] create enrollment", error);
    return jsonNoStore({ error: message }, { status });
  }
}
