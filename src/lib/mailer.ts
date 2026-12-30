import { SQYPING_EMAIL_APP_NAME } from "@/lib/email/brand";
import { writeMailSink } from "@/lib/mail-sink";
import { resolveMailOutboundMode } from "@/lib/outbound-safety";
import * as nodemailer from "nodemailer";
import type { Attachment } from "nodemailer";

export interface MailOptions {
  to: string | string[];
  subject: string;
  html?: string;
  text?: string;
  from?: string;
  attachments?: Attachment[];
}

function getEnv(name: string, fallback?: string): string {
  const v = process.env[name] ?? fallback;
  if (typeof v === "undefined" || v === "") {
    throw new Error(`Missing environment variable: ${name}`);
  }
  return v;
}

export async function sendMail(options: MailOptions): Promise<void> {
  if (resolveMailOutboundMode() === "sink") {
    writeMailSink(options);
    console.info("[mail-sink] message capturé, aucun envoi SMTP");
    return;
  }

  const host = getEnv("SMTP_HOST");
  const port = Number(getEnv("SMTP_PORT", "587"));
  const user = getEnv("SMTP_USER");
  const pass = getEnv("SMTP_PASS");
  const secure = String(process.env.SMTP_SECURE ?? "false").toLowerCase() === "true";
  const fromDefault =
    process.env.SMTP_FROM || `${SQYPING_EMAIL_APP_NAME} <${user}>`;

  const transporter = nodemailer.createTransport({
    host,
    port,
    secure,
    auth: {
      user,
      pass,
    },
  });

  await transporter.verify();

  await transporter.sendMail({
    from: options.from || fromDefault,
    to: options.to,
    subject: options.subject,
    text: options.text,
    html: options.html,
    attachments: options.attachments,
  });
}
