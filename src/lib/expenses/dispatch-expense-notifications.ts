import type { Firestore } from "firebase-admin/firestore";
import { getAppBaseUrl } from "@/lib/club-registration/stripe";
import { getSqyPingLogoAttachment } from "@/lib/email/logo-attachment";
import {
  buildExpenseApprovedEmail,
  buildExpenseRejectedEmail,
  buildExpenseReimbursedEmail,
  buildExpenseSubmittedManagerEmail,
  buildExpenseSubmittedSubmitterEmail,
} from "@/lib/email/expense-emails";
import { sendMail } from "@/lib/mailer";
import { expensePayoutMethodLabel } from "./payout-labels";
import { listExpenseManagerEmails } from "./list-manager-emails";
import type { ExpenseClaim, ExpensePayoutMethod } from "./types";

async function sendExpenseMail(options: {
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
    console.error(`[expenses] ${options.logContext}`, error);
  }
}

export async function notifyManagersOfExpenseSubmit(params: {
  db: Firestore;
  req: Request;
  claim: ExpenseClaim;
  isResubmission?: boolean;
}): Promise<void> {
  const emails = await listExpenseManagerEmails(params.db, {
    excludeUid: params.claim.createdByUid,
  });
  if (emails.length === 0) {
    return;
  }
  const appOrigin = getAppBaseUrl(params.req);
  const mail = buildExpenseSubmittedManagerEmail({
    claimId: params.claim.id,
    submitterDisplayName: params.claim.submitterDisplayName,
    mission: params.claim.mission,
    location: params.claim.location,
    totalTtcCents: params.claim.totalTtcCents,
    submittedAt: params.claim.submittedAt ?? params.claim.updatedAt,
    appOrigin,
    ...(params.isResubmission !== undefined
      ? { isResubmission: params.isResubmission }
      : {}),
  });
  await Promise.all(
    emails.map((to) =>
      sendExpenseMail({
        to,
        subject: mail.subject,
        html: mail.html,
        text: mail.text,
        logContext: "notifyManagersOfExpenseSubmit",
      })
    )
  );
}

export async function notifySubmitterOfExpenseSubmit(params: {
  req: Request;
  claim: ExpenseClaim;
  isResubmission?: boolean;
}): Promise<void> {
  const to = params.claim.submitterEmail;
  if (!to) {
    return;
  }
  const appOrigin = getAppBaseUrl(params.req);
  const mail = buildExpenseSubmittedSubmitterEmail({
    claimId: params.claim.id,
    submitterDisplayName: params.claim.submitterDisplayName,
    mission: params.claim.mission,
    totalTtcCents: params.claim.totalTtcCents,
    appOrigin,
    ...(params.isResubmission !== undefined
      ? { isResubmission: params.isResubmission }
      : {}),
  });
  await sendExpenseMail({
    to,
    subject: mail.subject,
    html: mail.html,
    text: mail.text,
    logContext: "notifySubmitterOfExpenseSubmit",
  });
}

export async function notifySubmitterOfExpenseDecision(params: {
  req: Request;
  claim: ExpenseClaim;
  kind: "approved" | "rejected";
  reason?: string;
}): Promise<void> {
  const to = params.claim.submitterEmail;
  if (!to) {
    return;
  }
  const appOrigin = getAppBaseUrl(params.req);
  const mail =
    params.kind === "approved"
      ? buildExpenseApprovedEmail({
          claimId: params.claim.id,
          submitterDisplayName: params.claim.submitterDisplayName,
          mission: params.claim.mission,
          totalTtcCents: params.claim.totalTtcCents,
          reviewedByDisplayName: params.claim.reviewedByDisplayName,
          appOrigin,
        })
      : buildExpenseRejectedEmail({
          claimId: params.claim.id,
          submitterDisplayName: params.claim.submitterDisplayName,
          mission: params.claim.mission,
          reason: params.reason ?? "Non précisé",
          appOrigin,
        });
  await sendExpenseMail({
    to,
    subject: mail.subject,
    html: mail.html,
    text: mail.text,
    logContext: "notifySubmitterOfExpenseDecision",
  });
}

export async function notifySubmitterOfExpenseReimbursed(params: {
  req: Request;
  claim: ExpenseClaim;
  amountInWords: string;
  paidAt: string;
  method: ExpensePayoutMethod;
  reference: string | null;
}): Promise<void> {
  const to = params.claim.submitterEmail;
  if (!to) {
    return;
  }
  const appOrigin = getAppBaseUrl(params.req);
  const mail = buildExpenseReimbursedEmail({
    claimId: params.claim.id,
    submitterDisplayName: params.claim.submitterDisplayName,
    mission: params.claim.mission,
    totalTtcCents: params.claim.totalTtcCents,
    amountInWords: params.amountInWords,
    paidAt: params.paidAt,
    methodLabel: expensePayoutMethodLabel(params.method),
    reference: params.reference,
    appOrigin,
  });
  await sendExpenseMail({
    to,
    subject: mail.subject,
    html: mail.html,
    text: mail.text,
    logContext: "notifySubmitterOfExpenseReimbursed",
  });
}
