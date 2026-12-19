import type { Firestore } from "firebase-admin/firestore";
import { getAppBaseUrl } from "@/lib/club-registration/stripe";
import { getSqyPingLogoAttachment } from "@/lib/email/logo-attachment";
import {
  buildAdvanceDueEmail,
  buildAdvancePaidEmail,
  buildAdvanceRequestedManagerEmail,
} from "@/lib/email/expense-advance-emails";
import { sendMail } from "@/lib/mailer";
import { listExpenseManagerEmails } from "@/lib/expenses/list-manager-emails";
import type { ExpenseAdvance } from "./types";

async function sendAdvanceMail(options: {
  to: string;
  subject: string;
  html: string;
  text: string;
  logContext: string;
}): Promise<void> {
  try {
    await sendMail({
      to: options.to,
      subject: options.subject,
      html: options.html,
      text: options.text,
      attachments: [getSqyPingLogoAttachment()],
    });
  } catch (error) {
    console.error(`[expense-advances] ${options.logContext}`, error);
  }
}

export async function notifyManagersOfAdvanceRequest(params: {
  db: Firestore;
  req: Request;
  advance: ExpenseAdvance;
}): Promise<void> {
  const emails = await listExpenseManagerEmails(params.db, {
    excludeUid: params.advance.beneficiaryUid,
  });
  if (emails.length === 0) {
    return;
  }
  const mail = buildAdvanceRequestedManagerEmail({
    advanceId: params.advance.id,
    beneficiaryDisplayName: params.advance.beneficiaryDisplayName,
    purpose: params.advance.purpose,
    amountCents: params.advance.amountCents,
    appOrigin: getAppBaseUrl(params.req),
  });
  await Promise.all(
    emails.map((to) =>
      sendAdvanceMail({
        to,
        ...mail,
        logContext: "notifyManagersOfAdvanceRequest",
      })
    )
  );
}

export async function notifyBeneficiaryOfAdvancePaid(params: {
  req: Request;
  advance: ExpenseAdvance;
}): Promise<void> {
  if (!params.advance.beneficiaryEmail) {
    return;
  }
  const mail = buildAdvancePaidEmail({
    purpose: params.advance.purpose,
    amountCents: params.advance.amountCents,
    appOrigin: getAppBaseUrl(params.req),
  });
  await sendAdvanceMail({
    to: params.advance.beneficiaryEmail,
    ...mail,
    logContext: "notifyBeneficiaryOfAdvancePaid",
  });
}

export async function notifyBeneficiaryOfAdvanceDue(params: {
  req: Request;
  advance: ExpenseAdvance;
}): Promise<void> {
  if (!params.advance.beneficiaryEmail) {
    return;
  }
  const mail = buildAdvanceDueEmail({
    remainingCents: params.advance.remainingCents,
    purpose: params.advance.purpose,
    appOrigin: getAppBaseUrl(params.req),
  });
  await sendAdvanceMail({
    to: params.advance.beneficiaryEmail,
    ...mail,
    logContext: "notifyBeneficiaryOfAdvanceDue",
  });
}
