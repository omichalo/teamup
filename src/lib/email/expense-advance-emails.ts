import { SQYPING_EMAIL_APP_NAME } from "@/lib/email/brand";
import { escapeHtml } from "@/lib/email/escape-html";
import {
  buildSqyPingEmailLayout,
  emailParagraph,
} from "@/lib/email/layout";
import { formatCentsAsEuros } from "@/lib/pricing/format";

export function buildAdvanceRequestedManagerEmail(params: {
  advanceId: string;
  beneficiaryDisplayName: string;
  purpose: string;
  amountCents: number;
  appOrigin: string;
}): { subject: string; html: string; text: string } {
  const origin = params.appOrigin.replace(/\/$/, "");
  const link = `${origin}/club/notes-de-frais/gestion?advanceId=${encodeURIComponent(params.advanceId)}`;
  const amount = formatCentsAsEuros(params.amountCents);
  const subject = `Avance sur frais à valider — ${params.beneficiaryDisplayName} (${amount})`;
  const html = buildSqyPingEmailLayout({
    title: subject,
    appOrigin: origin,
    bodyHtml: [
      emailParagraph(
        `<strong>${escapeHtml(params.beneficiaryDisplayName)}</strong> demande une avance de <strong>${escapeHtml(amount)}</strong>.`
      ),
      emailParagraph(`Motif : ${escapeHtml(params.purpose)}`),
      emailParagraph(
        `<a href="${escapeHtml(link)}">Ouvrir la file des notes de frais</a>`
      ),
    ].join(""),
  });
  const text = [
    `${params.beneficiaryDisplayName} demande une avance de ${amount}.`,
    `Motif : ${params.purpose}`,
    link,
  ].join("\n");
  return { subject, html, text };
}

export function buildAdvancePaidEmail(params: {
  purpose: string;
  amountCents: number;
  appOrigin: string;
}): { subject: string; html: string; text: string } {
  const origin = params.appOrigin.replace(/\/$/, "");
  const link = `${origin}/club/notes-de-frais`;
  const amount = formatCentsAsEuros(params.amountCents);
  const subject = `Avance sur frais versée — ${amount}`;
  const html = buildSqyPingEmailLayout({
    title: subject,
    appOrigin: origin,
    bodyHtml: [
      emailParagraph(
        `${escapeHtml(SQYPING_EMAIL_APP_NAME)} : votre avance de <strong>${escapeHtml(amount)}</strong> a été versée.`
      ),
      emailParagraph(`Motif : ${escapeHtml(params.purpose)}`),
      emailParagraph(
        "Déclarez ensuite vos dépenses dans une note de frais : l’avance sera déduite à la validation."
      ),
      emailParagraph(`<a href="${escapeHtml(link)}">Voir mes notes de frais</a>`),
    ].join(""),
  });
  const text = [
    `Votre avance de ${amount} a été versée.`,
    `Motif : ${params.purpose}`,
    "Déclarez ensuite vos dépenses dans une note de frais.",
    link,
  ].join("\n");
  return { subject, html, text };
}

export function buildAdvanceDueEmail(params: {
  remainingCents: number;
  purpose: string;
  appOrigin: string;
}): { subject: string; html: string; text: string } {
  const origin = params.appOrigin.replace(/\/$/, "");
  const link = `${origin}/club/notes-de-frais`;
  const amount = formatCentsAsEuros(params.remainingCents);
  const subject = `Reliquat d’avance à rendre — ${amount}`;
  const html = buildSqyPingEmailLayout({
    title: subject,
    appOrigin: origin,
    bodyHtml: [
      emailParagraph(
        `Il reste <strong>${escapeHtml(amount)}</strong> d’avance à rendre au club.`
      ),
      emailParagraph(`Motif de l’avance : ${escapeHtml(params.purpose)}`),
      emailParagraph(`<a href="${escapeHtml(link)}">Voir mes notes de frais</a>`),
    ].join(""),
  });
  const text = [
    `Il reste ${amount} d’avance à rendre au club.`,
    `Motif : ${params.purpose}`,
    link,
  ].join("\n");
  return { subject, html, text };
}
