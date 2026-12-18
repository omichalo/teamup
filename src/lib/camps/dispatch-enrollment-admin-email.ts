import type { Firestore } from "firebase-admin/firestore";
import type { UserRole } from "@/lib/auth/roles";
import { getRoleLabel } from "@/lib/auth/role-labels";
import { resolveAppOrigin } from "@/lib/auth/resolve-app-origin";
import { formatPersonDisplayName } from "@/lib/shared/person-name-format";
import { toFrenchPhoneMaskedDisplay } from "@/lib/club-registration/phone-fr";
import { buildCampEnrollmentSecretaryEmail } from "@/lib/email/camp-enrollment-secretary-email";
import { getSqyPingLogoAttachment } from "@/lib/email/logo-attachment";
import { sendMail } from "@/lib/mailer";
import { adminAuth } from "@/lib/firebase-admin";
import {
  formatCampDateLabel,
  formatCampDateLong,
  formatSessionTimeRange,
} from "./format";
import { listCampAdminEmails } from "./list-admin-emails";
import { listSessionsForStage } from "./store-sessions";
import type { CampEnrollment, CampStage } from "./types";

async function resolveAuthorEmail(uid: string): Promise<string | null> {
  try {
    const user = await adminAuth.getUser(uid);
    const email = user.email?.trim();
    return email && email.includes("@") ? email : null;
  } catch {
    return null;
  }
}

export async function dispatchCampEnrollmentAdminEmail(params: {
  db: Firestore;
  req: Request;
  stage: CampStage;
  enrollment: CampEnrollment;
  createdByUid: string;
  createdByRole: UserRole;
}): Promise<void> {
  try {
    const recipients = await listCampAdminEmails(params.db);
    if (recipients.length === 0) {
      console.warn("[camps] no admin emails for enrollment notification");
      return;
    }

    const sessions = await listSessionsForStage(params.db, params.stage.id);
    const byId = new Map(sessions.map((s) => [s.id, s]));
    const selected = params.enrollment.selectAllSessions
      ? sessions
      : params.enrollment.sessionIds
          .map((id) => byId.get(id))
          .filter((s): s is NonNullable<typeof s> => Boolean(s));

    const sessionLabels = selected.map((session) => {
      const base = `${formatCampDateLong(session.date)} · ${formatSessionTimeRange(
        session.startMinutes,
        session.endMinutes
      )}`;
      return session.label ? `${base} · ${session.label}` : base;
    });

    const sessionsSummary = params.enrollment.selectAllSessions
      ? `Tous les créneaux (${sessions.length})`
      : `${selected.length} créneau${selected.length === 1 ? "" : "x"}`;

    const participantName =
      formatPersonDisplayName(
        params.enrollment.person.firstName,
        params.enrollment.person.lastName
      ) || "Participant";

    const createdByEmail = await resolveAuthorEmail(params.createdByUid);
    const appOrigin = resolveAppOrigin(params.req);
    const mail = buildCampEnrollmentSecretaryEmail({
      stageTitle: params.stage.title,
      stageDateRangeLabel: `${formatCampDateLabel(params.stage.startDate)} → ${formatCampDateLabel(params.stage.endDate)}`,
      participantName,
      participantKindLabel:
        params.enrollment.kind === "member" ? "Adhérent" : "Extérieur",
      participantPhone: toFrenchPhoneMaskedDisplay(
        params.enrollment.person.phone
      ),
      participantEmail: params.enrollment.person.email,
      sessionsSummary,
      sessionLabels,
      createdByRoleLabel: getRoleLabel(params.createdByRole),
      createdByEmail,
      stageId: params.stage.id,
      appOrigin,
    });

    await Promise.all(
      recipients.map((to) =>
        sendMail({
          to,
          subject: mail.subject,
          html: mail.html,
          text: mail.text,
          attachments: [getSqyPingLogoAttachment()],
        })
      )
    );
  } catch (error) {
    console.error("[camps] enrollment admin email", error);
  }
}
