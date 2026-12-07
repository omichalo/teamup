import { formatCentsAsEuros } from "@/lib/pricing/format";
import {
  assertPaymentDocFontsExist,
  PAYMENT_DOC_FONT_BOLD,
  PAYMENT_DOC_FONT_REGULAR,
  PAYMENT_DOC_PAGE_MARGIN,
  registerPaymentDocFonts,
  resolvePaymentDocLogoPath,
} from "@/lib/club-registration/payment-documents/pdf-kit-shared";
import { amountTtcCentsInWords } from "./amounts";
import { expenseCategoryLabel } from "./categories";
import { EXPENSE_ATTESTATION_TEXT } from "./constants";
import { expensePayoutMethodLabel } from "./payout-labels";
import { expenseStatusLabel } from "./status";
import type { ExpenseClaim } from "./types";

export async function buildExpenseClaimPdf(
  claim: ExpenseClaim
): Promise<Uint8Array> {
  assertPaymentDocFontsExist();
  const { default: PDFDocument } = await import("pdfkit");

  const doc = new PDFDocument({
    size: "A4",
    margin: PAYMENT_DOC_PAGE_MARGIN,
    info: {
      Title: `Note de frais ${claim.id}`,
      Author: "SQY Ping — TeamUp",
    },
  });
  registerPaymentDocFonts(doc);

  const chunks: Buffer[] = [];
  doc.on("data", (chunk: Buffer) => chunks.push(chunk));

  const done = new Promise<Uint8Array>((resolve, reject) => {
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);
  });

  try {
    doc.image(resolvePaymentDocLogoPath(), PAYMENT_DOC_PAGE_MARGIN, 40, {
      width: 72,
    });
  } catch {
    // logo optionnel
  }

  doc
    .font(PAYMENT_DOC_FONT_BOLD)
    .fontSize(16)
    .text("Note de frais", PAYMENT_DOC_PAGE_MARGIN + 90, 48);
  doc
    .font(PAYMENT_DOC_FONT_REGULAR)
    .fontSize(10)
    .fillColor("#445")
    .text(`Réf. ${claim.id}`, PAYMENT_DOC_PAGE_MARGIN + 90, 70)
    .text(`Statut : ${expenseStatusLabel(claim.status)}`, PAYMENT_DOC_PAGE_MARGIN + 90, 84);

  let y = 120;
  doc.fillColor("#111").font(PAYMENT_DOC_FONT_BOLD).fontSize(11).text("Demandeur", PAYMENT_DOC_PAGE_MARGIN, y);
  y += 16;
  doc
    .font(PAYMENT_DOC_FONT_REGULAR)
    .fontSize(10)
    .text(claim.submitterDisplayName, PAYMENT_DOC_PAGE_MARGIN, y);
  y += 14;
  if (claim.submitterEmail) {
    doc.text(claim.submitterEmail, PAYMENT_DOC_PAGE_MARGIN, y);
    y += 14;
  }

  y += 8;
  doc.font(PAYMENT_DOC_FONT_BOLD).text("Mission", PAYMENT_DOC_PAGE_MARGIN, y);
  y += 14;
  doc.font(PAYMENT_DOC_FONT_REGULAR).text(claim.mission, {
    width: 500,
  });
  y = doc.y + 8;
  doc.font(PAYMENT_DOC_FONT_BOLD).text("Lieu", PAYMENT_DOC_PAGE_MARGIN, y);
  y += 14;
  doc.font(PAYMENT_DOC_FONT_REGULAR).text(claim.location);
  y = doc.y + 12;

  doc.font(PAYMENT_DOC_FONT_BOLD).text("Dépenses", PAYMENT_DOC_PAGE_MARGIN, y);
  y = doc.y + 8;

  for (const line of claim.lines) {
    if (y > 720) {
      doc.addPage();
      y = PAYMENT_DOC_PAGE_MARGIN;
    }
    doc
      .font(PAYMENT_DOC_FONT_REGULAR)
      .fontSize(9)
      .text(
        `${line.spentOn} · ${expenseCategoryLabel(line.category)} · ${line.label}`,
        PAYMENT_DOC_PAGE_MARGIN,
        y,
        { width: 360 }
      );
    doc.text(formatCentsAsEuros(line.amountTtcCents), PAYMENT_DOC_PAGE_MARGIN + 360, y, {
      width: 140,
      align: "right",
    });
    y = Math.max(doc.y, y) + 10;
  }

  y += 6;
  doc
    .font(PAYMENT_DOC_FONT_BOLD)
    .fontSize(11)
    .text(
      `Total TTC : ${formatCentsAsEuros(claim.totalTtcCents)}`,
      PAYMENT_DOC_PAGE_MARGIN,
      y
    );
  y = doc.y + 16;

  doc.font(PAYMENT_DOC_FONT_BOLD).fontSize(10).text("Attestation", PAYMENT_DOC_PAGE_MARGIN, y);
  y = doc.y + 6;
  doc.font(PAYMENT_DOC_FONT_REGULAR).fontSize(9).text(EXPENSE_ATTESTATION_TEXT, {
    width: 500,
  });
  y = doc.y + 6;
  if (claim.attestedAt) {
    doc.text(
      `Attesté le ${claim.attestedAt.slice(0, 10)} par ${claim.submitterDisplayName}`
    );
    y = doc.y + 10;
  }

  if (claim.reviewedAt && claim.reviewedByDisplayName) {
    doc
      .font(PAYMENT_DOC_FONT_BOLD)
      .text(
        `Validation : ${claim.reviewedByDisplayName} le ${claim.reviewedAt.slice(0, 10)}`
      );
    if (claim.rejectionReason) {
      doc.font(PAYMENT_DOC_FONT_REGULAR).text(`Motif de refus : ${claim.rejectionReason}`);
    }
    y = doc.y + 10;
  }

  if (claim.reimbursement) {
    doc.font(PAYMENT_DOC_FONT_BOLD).text("Remboursement");
    doc
      .font(PAYMENT_DOC_FONT_REGULAR)
      .text(
        `Remboursement de la somme de ${amountTtcCentsInWords(claim.reimbursement.amountTtcCents)}, effectué le ${claim.reimbursement.paidAt}.`
      );
    doc.text(
      `Mode : ${expensePayoutMethodLabel(claim.reimbursement.method)} · Par ${claim.reimbursement.markedByDisplayName}`
    );
    if (claim.reimbursement.reference) {
      doc.text(`Référence : ${claim.reimbursement.reference}`);
    }
  }

  doc
    .font(PAYMENT_DOC_FONT_REGULAR)
    .fontSize(8)
    .fillColor("#666")
    .text(
      `Mode de remboursement souhaité : ${expensePayoutMethodLabel(claim.payoutMethodPreferred)}`,
      PAYMENT_DOC_PAGE_MARGIN,
      780
    );

  doc.end();
  return done;
}
