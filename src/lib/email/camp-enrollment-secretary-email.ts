import { SQYPING_EMAIL_APP_NAME } from "@/lib/email/brand";
import { escapeHtml } from "@/lib/email/escape-html";
import {
  buildSqyPingEmailLayout,
  emailMutedParagraph,
  emailParagraph,
  emailSectionTitle,
} from "@/lib/email/layout";

export type CampEnrollmentSecretaryEmailContent = {
  stageTitle: string;
  stageDateRangeLabel: string;
  participantName: string;
  participantKindLabel: string;
  participantPhone: string;
  participantEmail: string;
  sessionsSummary: string;
  sessionLabels: string[];
  createdByRoleLabel: string;
  createdByEmail: string | null;
  stageId: string;
  appOrigin: string;
};

function emailInfoLine(label: string, value: string): string {
  return emailParagraph(
    `<strong>${escapeHtml(label)}</strong>&nbsp;: ${escapeHtml(value)}`
  );
}

export function buildCampEnrollmentSecretaryEmail(
  options: CampEnrollmentSecretaryEmailContent
): { html: string; text: string; subject: string } {
  const stageUrl = `${options.appOrigin.replace(/\/$/, "")}/club/stages/${encodeURIComponent(options.stageId)}`;
  const safeName = escapeHtml(options.participantName);
  const safeStage = escapeHtml(options.stageTitle);

  const sessionLinesHtml =
    options.sessionLabels.length > 0
      ? `<ul style="margin:0;padding-left:20px;">${options.sessionLabels
          .map((label) => `<li>${escapeHtml(label)}</li>`)
          .join("")}</ul>`
      : emailMutedParagraph(escapeHtml(options.sessionsSummary));

  const authorLine = options.createdByEmail
    ? `${options.createdByRoleLabel} (${options.createdByEmail})`
    : options.createdByRoleLabel;

  const bodyHtml = [
    emailParagraph("Bonjour,"),
    emailParagraph(
      `Une nouvelle inscription au stage <strong>${safeStage}</strong> a été enregistrée sur <strong>${escapeHtml(SQYPING_EMAIL_APP_NAME)}</strong> pour <strong>${safeName}</strong>.`
    ),
    emailSectionTitle("Participant"),
    emailInfoLine("Nom", options.participantName),
    emailInfoLine("Type", options.participantKindLabel),
    emailInfoLine("Téléphone", options.participantPhone),
    emailInfoLine("E-mail", options.participantEmail),
    emailSectionTitle("Stage"),
    emailInfoLine("Titre", options.stageTitle),
    emailInfoLine("Dates", options.stageDateRangeLabel),
    emailInfoLine("Créneaux", options.sessionsSummary),
    sessionLinesHtml,
    emailSectionTitle("Saisie"),
    emailInfoLine("Inscrit par", authorLine),
    emailMutedParagraph(
      "Ouvrez la fiche stage pour vérifier l'inscription ou ajuster les créneaux."
    ),
  ].join("");

  const textLines = [
    "Bonjour,",
    "",
    `Nouvelle inscription au stage « ${options.stageTitle} » pour ${options.participantName}.`,
    "",
    `Nom : ${options.participantName}`,
    `Type : ${options.participantKindLabel}`,
    `Téléphone : ${options.participantPhone}`,
    `E-mail : ${options.participantEmail}`,
    "",
    `Stage : ${options.stageTitle}`,
    `Dates : ${options.stageDateRangeLabel}`,
    `Créneaux : ${options.sessionsSummary}`,
    ...options.sessionLabels.map((label) => `  - ${label}`),
    "",
    `Inscrit par : ${authorLine}`,
    "",
    `Ouvrir le stage : ${stageUrl}`,
    "",
    SQYPING_EMAIL_APP_NAME,
  ];

  const html = buildSqyPingEmailLayout({
    title: "Nouvelle inscription stage",
    preheader: `Inscription : ${options.participantName} — ${options.stageTitle}`,
    bodyHtml,
    appOrigin: options.appOrigin,
    primaryAction: {
      label: "Ouvrir le stage",
      url: stageUrl,
    },
    fallbackLink: stageUrl,
  });

  return {
    html,
    text: textLines.join("\n"),
    subject: `Nouvelle inscription stage — ${options.participantName} — ${options.stageTitle}`,
  };
}
