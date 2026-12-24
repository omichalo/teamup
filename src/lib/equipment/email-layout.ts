import type { Attachment } from "nodemailer";
import { SQYPING_COLORS } from "@/lib/email/brand";
import { escapeHtml } from "@/lib/email/escape-html";
import {
  buildSqyPingEmailLayout,
  emailParagraph,
  emailSecretariatContactHtml,
  type EmailNoticeVariant,
} from "@/lib/email/layout";
import { getSqyPingLogoAttachment } from "@/lib/email/logo-attachment";

export function equipmentEmailLink(url: string, label: string): string {
  return `<a href="${escapeHtml(url)}" style="color: ${SQYPING_COLORS.primary.main}; text-decoration: none;">${escapeHtml(label)}</a>`;
}

export function equipmentEmailHtml(params: {
  title: string;
  greetingName: string;
  paragraphs: string[];
  appOrigin: string;
  orderUrl: string;
  preheader?: string;
  noticeHtml?: string;
  noticeVariant?: EmailNoticeVariant;
}): string {
  const bodyHtml = [
    emailParagraph(`Bonjour ${escapeHtml(params.greetingName)},`),
    ...params.paragraphs.map((paragraph) => emailParagraph(paragraph)),
  ].join("");

  return buildSqyPingEmailLayout({
    title: params.title,
    preheader: params.preheader ?? params.title,
    bodyHtml,
    appOrigin: params.appOrigin,
    primaryAction: {
      label: "Voir la commande",
      url: params.orderUrl,
    },
    fallbackLink: params.orderUrl,
    noticeHtml:
      params.noticeHtml ??
      `<p style="margin: 0; font-size: 14px; line-height: 1.6;">${emailSecretariatContactHtml()}</p>`,
    noticeVariant: params.noticeVariant ?? "info",
  });
}

export function equipmentPdfAttachment(
  filename: string,
  content: Buffer
): Attachment {
  return {
    filename,
    content,
    contentType: "application/pdf",
  };
}

export function equipmentEmailAttachments(pdfs: Attachment[]): Attachment[] {
  return [getSqyPingLogoAttachment(), ...pdfs];
}
