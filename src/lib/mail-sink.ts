import * as fs from "fs";
import * as path from "path";
import type { MailOptions } from "@/lib/mailer";

export type MailSinkRecord = {
  capturedAt: string;
  to: string | string[];
  subject: string;
  from?: string | undefined;
  hasHtml: boolean;
  hasText: boolean;
  attachmentCount: number;
};

function resolveSinkDir(): string {
  const configured = process.env.TEAMUP_MAIL_SINK_DIR?.trim();
  if (configured) {
    return configured;
  }
  return path.join(process.cwd(), ".mail-sink");
}

/** Enregistre un mail sans SMTP. Le corps n'est pas journalisé. */
export function writeMailSink(options: MailOptions): MailSinkRecord {
  const dir = resolveSinkDir();
  fs.mkdirSync(dir, { recursive: true });
  const record: MailSinkRecord = {
    capturedAt: new Date().toISOString(),
    to: options.to,
    subject: options.subject,
    from: options.from,
    hasHtml: Boolean(options.html),
    hasText: Boolean(options.text),
    attachmentCount: options.attachments?.length ?? 0,
  };
  fs.appendFileSync(
    path.join(dir, "outbox.jsonl"),
    `${JSON.stringify(record)}\n`,
    "utf8"
  );
  return record;
}
