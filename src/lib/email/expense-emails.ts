import { SQYPING_EMAIL_APP_NAME } from "@/lib/email/brand";
import { escapeHtml } from "@/lib/email/escape-html";
import {
  buildSqyPingEmailLayout,
  emailMutedParagraph,
  emailParagraph,
  emailSectionTitle,
} from "@/lib/email/layout";
import { formatCentsAsEuros } from "@/lib/pricing/format";

function formatExpenseDateFr(iso: string): string {
  const day = iso.slice(0, 10);
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(day);
  if (!match) {
    return day;
  }
  return `${match[3]}/${match[2]}/${match[1]}`;
}

function emailInfoLine(label: string, value: string): string {
  return emailParagraph(
    `<strong>${escapeHtml(label)}</strong>&nbsp;: ${escapeHtml(value)}`
  );
}

function infoLinesText(lines: Array<[string, string]>): string {
  return lines.map(([label, value]) => `${label} : ${value}`).join("\n");
}

export function buildExpenseSubmittedManagerEmail(params: {
  claimId: string;
  submitterDisplayName: string;
  mission: string;
  location: string;
  totalTtcCents: number;
  submittedAt: string;
  appOrigin: string;
  isResubmission?: boolean;
}): { subject: string; html: string; text: string } {
  const origin = params.appOrigin.replace(/\/$/, "");
  const link = `${origin}/club/notes-de-frais/gestion?id=${encodeURIComponent(params.claimId)}`;
  const amount = formatCentsAsEuros(params.totalTtcCents);
  const submittedFr = formatExpenseDateFr(params.submittedAt);
  const resubmitted = Boolean(params.isResubmission);
  const subject = resubmitted
    ? `Note de frais à revalider — ${params.submitterDisplayName} (${amount})`
    : `Note de frais à valider — ${params.submitterDisplayName} (${amount})`;

  const details: Array<[string, string]> = [
    ["Demandeur", params.submitterDisplayName],
    ["Mission", params.mission],
    ["Lieu", params.location],
    ["Montant TTC", amount],
    [resubmitted ? "Resoumise le" : "Soumise le", submittedFr],
  ];

  const intro = resubmitted
    ? `Une note de frais précédemment refusée a été <strong>corrigée et resoumise</strong> sur <strong>${escapeHtml(SQYPING_EMAIL_APP_NAME)}</strong>. Elle attend à nouveau votre validation.`
    : `Une note de frais vient d'être soumise sur <strong>${escapeHtml(SQYPING_EMAIL_APP_NAME)}</strong> et attend votre validation.`;
  const introText = resubmitted
    ? `Une note de frais précédemment refusée a été corrigée et resoumise sur ${SQYPING_EMAIL_APP_NAME}. Elle attend à nouveau votre validation.`
    : `Une note de frais vient d'être soumise sur ${SQYPING_EMAIL_APP_NAME} et attend votre validation.`;

  const bodyHtml = [
    emailParagraph("Bonjour,"),
    emailParagraph(intro),
    emailSectionTitle("Détail de la demande"),
    ...details.map(([label, value]) => emailInfoLine(label, value)),
    emailMutedParagraph(
      "Ouvrez la file de validation pour consulter les justificatifs, puis valider ou refuser la note."
    ),
  ].join("");

  const html = buildSqyPingEmailLayout({
    title: resubmitted ? "Note de frais à revalider" : "Note de frais à valider",
    preheader: `${params.submitterDisplayName} — ${amount} — ${params.mission}`,
    bodyHtml,
    appOrigin: origin,
    primaryAction: { label: "Ouvrir la file de validation", url: link },
    fallbackLink: link,
  });

  const text = [
    "Bonjour,",
    "",
    introText,
    "",
    infoLinesText(details),
    "",
    `Ouvrir la file de validation : ${link}`,
    "",
    SQYPING_EMAIL_APP_NAME,
  ].join("\n");

  return { subject, html, text };
}

export function buildExpenseSubmittedSubmitterEmail(params: {
  claimId: string;
  submitterDisplayName: string;
  mission: string;
  totalTtcCents: number;
  appOrigin: string;
  isResubmission?: boolean;
}): { subject: string; html: string; text: string } {
  const origin = params.appOrigin.replace(/\/$/, "");
  const link = `${origin}/club/notes-de-frais?id=${encodeURIComponent(params.claimId)}`;
  const amount = formatCentsAsEuros(params.totalTtcCents);
  const resubmitted = Boolean(params.isResubmission);
  const subject = resubmitted
    ? `Note de frais renvoyée — ${amount}`
    : `Note de frais bien reçue — ${amount}`;

  const receivedHtml = resubmitted
    ? `Nous avons bien reçu la <strong>version corrigée</strong> de votre note de frais concernant <strong>${escapeHtml(params.mission)}</strong> pour un montant de <strong>${escapeHtml(amount)}</strong> TTC.`
    : `Nous avons bien reçu votre note de frais concernant <strong>${escapeHtml(params.mission)}</strong> pour un montant de <strong>${escapeHtml(amount)}</strong> TTC.`;
  const receivedText = resubmitted
    ? `Nous avons bien reçu la version corrigée de votre note de frais concernant ${params.mission} pour un montant de ${amount} TTC.`
    : `Nous avons bien reçu votre note de frais concernant ${params.mission} pour un montant de ${amount} TTC.`;

  const bodyHtml = [
    emailParagraph(
      `Bonjour ${escapeHtml(params.submitterDisplayName)},`
    ),
    emailParagraph(receivedHtml),
    emailParagraph(
      "Elle est maintenant en attente de validation. Vous serez informé(e) par e-mail dès qu'une décision aura été prise (validation, refus ou remboursement)."
    ),
    emailMutedParagraph(
      "Conservez cet e-mail : il contient le lien vers le suivi de votre note."
    ),
  ].join("");

  const html = buildSqyPingEmailLayout({
    title: resubmitted ? "Note de frais renvoyée" : "Note de frais bien reçue",
    preheader: resubmitted
      ? `Votre note corrigée « ${params.mission} » (${amount}) a bien été renvoyée.`
      : `Votre note « ${params.mission} » (${amount}) a bien été transmise.`,
    bodyHtml,
    appOrigin: origin,
    primaryAction: { label: "Voir ma note", url: link },
    fallbackLink: link,
  });

  const text = [
    `Bonjour ${params.submitterDisplayName},`,
    "",
    receivedText,
    "Elle est en attente de validation. Vous serez informé(e) par e-mail des prochaines étapes.",
    "",
    `Voir ma note : ${link}`,
    "",
    SQYPING_EMAIL_APP_NAME,
  ].join("\n");

  return { subject, html, text };
}

export function buildExpenseApprovedEmail(params: {
  claimId: string;
  submitterDisplayName: string;
  mission: string;
  totalTtcCents: number;
  reviewedByDisplayName: string | null;
  appOrigin: string;
}): { subject: string; html: string; text: string } {
  const origin = params.appOrigin.replace(/\/$/, "");
  const link = `${origin}/club/notes-de-frais?id=${encodeURIComponent(params.claimId)}`;
  const amount = formatCentsAsEuros(params.totalTtcCents);
  const subject = `Note de frais validée — ${amount}`;
  const reviewer = params.reviewedByDisplayName?.trim() || null;

  const bodyHtml = [
    emailParagraph(
      `Bonjour ${escapeHtml(params.submitterDisplayName)},`
    ),
    emailParagraph(
      `Votre note de frais concernant <strong>${escapeHtml(params.mission)}</strong> a été <strong>validée</strong>${
        reviewer ? ` par ${escapeHtml(reviewer)}` : ""
      }.`
    ),
    emailInfoLine("Montant TTC", amount),
    emailParagraph(
      "Le remboursement sera effectué hors TeamUp (virement, chèque ou espèces selon le mode convenu). Vous recevrez un nouvel e-mail lorsque le remboursement aura été enregistré."
    ),
    emailMutedParagraph(
      "Aucune action n'est requise de votre part pour le moment."
    ),
  ].join("");

  const html = buildSqyPingEmailLayout({
    title: "Note de frais validée",
    preheader: `Votre note « ${params.mission} » (${amount}) a été validée.`,
    bodyHtml,
    appOrigin: origin,
    primaryAction: { label: "Voir ma note", url: link },
    fallbackLink: link,
  });

  const text = [
    `Bonjour ${params.submitterDisplayName},`,
    "",
    `Votre note de frais concernant ${params.mission} a été validée${
      reviewer ? ` par ${reviewer}` : ""
    }.`,
    `Montant TTC : ${amount}`,
    "Le remboursement sera effectué hors TeamUp. Vous serez informé(e) lorsqu'il aura été enregistré.",
    "",
    `Voir ma note : ${link}`,
    "",
    SQYPING_EMAIL_APP_NAME,
  ].join("\n");

  return { subject, html, text };
}

export function buildExpenseRejectedEmail(params: {
  claimId: string;
  submitterDisplayName: string;
  mission: string;
  reason: string;
  appOrigin: string;
}): { subject: string; html: string; text: string } {
  const origin = params.appOrigin.replace(/\/$/, "");
  const link = `${origin}/club/notes-de-frais?id=${encodeURIComponent(params.claimId)}`;
  const subject = `Note de frais refusée — ${params.mission}`;

  const bodyHtml = [
    emailParagraph(
      `Bonjour ${escapeHtml(params.submitterDisplayName)},`
    ),
    emailParagraph(
      `Votre note de frais concernant <strong>${escapeHtml(params.mission)}</strong> a été <strong>refusée</strong>.`
    ),
    emailInfoLine("Motif", params.reason),
    emailParagraph(
      "Vous pouvez corriger la note (montants, justificatifs, informations) puis la resoumettre pour une nouvelle validation."
    ),
  ].join("");

  const html = buildSqyPingEmailLayout({
    title: "Note de frais refusée",
    preheader: `Motif : ${params.reason}`,
    bodyHtml,
    appOrigin: origin,
    primaryAction: { label: "Corriger ma note", url: link },
    fallbackLink: link,
    noticeVariant: "warning",
    noticeHtml: `<p style="margin: 0; font-size: 14px; line-height: 1.6;"><strong>Prochaine étape</strong> — corrigez la note puis resoumettez-la.</p>`,
  });

  const text = [
    `Bonjour ${params.submitterDisplayName},`,
    "",
    `Votre note de frais concernant ${params.mission} a été refusée.`,
    `Motif : ${params.reason}`,
    "",
    "Corrigez la note puis resoumettez-la.",
    `Corriger ma note : ${link}`,
    "",
    SQYPING_EMAIL_APP_NAME,
  ].join("\n");

  return { subject, html, text };
}

export function buildExpenseReimbursedEmail(params: {
  claimId: string;
  submitterDisplayName: string;
  mission: string;
  totalTtcCents: number;
  amountInWords: string;
  paidAt: string;
  methodLabel: string;
  reference: string | null;
  appOrigin: string;
}): { subject: string; html: string; text: string } {
  const origin = params.appOrigin.replace(/\/$/, "");
  const link = `${origin}/club/notes-de-frais?id=${encodeURIComponent(params.claimId)}`;
  const amount = formatCentsAsEuros(params.totalTtcCents);
  const paidFr = formatExpenseDateFr(params.paidAt);
  const subject = `Note de frais remboursée — ${amount}`;
  const reference = params.reference?.trim() || null;

  const details: Array<[string, string]> = [
    ["Mission", params.mission],
    ["Montant TTC", amount],
    ["Montant en lettres", params.amountInWords],
    ["Date de paiement", paidFr],
    ["Mode", params.methodLabel],
  ];
  if (reference) {
    details.push(["Référence", reference]);
  }

  const bodyHtml = [
    emailParagraph(
      `Bonjour ${escapeHtml(params.submitterDisplayName)},`
    ),
    emailParagraph(
      `Le remboursement de votre note de frais concernant <strong>${escapeHtml(params.mission)}</strong> a été <strong>enregistré</strong>.`
    ),
    emailSectionTitle("Détail du remboursement"),
    ...details.map(([label, value]) => emailInfoLine(label, value)),
    emailMutedParagraph(
      "Conservez cet e-mail comme confirmation du remboursement côté club."
    ),
  ].join("");

  const html = buildSqyPingEmailLayout({
    title: "Note de frais remboursée",
    preheader: `Remboursement de ${amount} enregistré le ${paidFr}.`,
    bodyHtml,
    appOrigin: origin,
    primaryAction: { label: "Voir ma note", url: link },
    fallbackLink: link,
  });

  const text = [
    `Bonjour ${params.submitterDisplayName},`,
    "",
    `Le remboursement de votre note de frais concernant ${params.mission} a été enregistré.`,
    "",
    infoLinesText(details),
    "",
    `Voir ma note : ${link}`,
    "",
    SQYPING_EMAIL_APP_NAME,
  ].join("\n");

  return { subject, html, text };
}
