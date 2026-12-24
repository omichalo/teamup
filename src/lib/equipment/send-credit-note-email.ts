import { escapeHtml } from "@/lib/email/escape-html";
import { sendMail } from "@/lib/mailer";
import { formatCentsAsEuros } from "@/lib/pricing/format";
import { buildEquipmentCreditNotePdf } from "./build-credit-note-pdf";
import {
  equipmentEmailAttachments,
  equipmentEmailHtml,
  equipmentPdfAttachment,
} from "./email-layout";
import type { EquipmentOrder } from "./types";

export async function sendEquipmentCreditNoteEmail(params: {
  order: EquipmentOrder;
  appBaseUrl: string;
}): Promise<void> {
  const to = params.order.beneficiaryEmail;
  if (!to || !params.order.creditNoteNumber || !params.order.invoiceNumber) {
    return;
  }
  const pdf = await buildEquipmentCreditNotePdf(params.order);
  const orderUrl = `${params.appBaseUrl}/club/materiel/commandes/${params.order.id}`;
  const amount = formatCentsAsEuros(params.order.totalCents);
  const refundLine =
    params.order.paymentStatus === "paid"
      ? "Le club vous indiquera les modalités de remboursement."
      : "Cette facture n’est plus à régler.";
  await sendMail({
    to,
    subject: `Avoir matériel ${params.order.creditNoteNumber} — SQY Ping`,
    html: equipmentEmailHtml({
      title: "Avoir matériel",
      greetingName: params.order.beneficiaryName,
      paragraphs: [
        `La commande <strong>${escapeHtml(params.order.orderNumber)}</strong> a été annulée.`,
        `L’avoir <strong>${escapeHtml(params.order.creditNoteNumber)}</strong> (${escapeHtml(amount)}), lié à la facture ${escapeHtml(params.order.invoiceNumber)}, est joint.`,
        refundLine,
      ],
      appOrigin: params.appBaseUrl,
      orderUrl,
      preheader: `Avoir ${params.order.creditNoteNumber} pour la commande ${params.order.orderNumber}.`,
    }),
    text: `Avoir ${params.order.creditNoteNumber}, facture ${params.order.invoiceNumber}, ${amount}. ${orderUrl}`,
    attachments: equipmentEmailAttachments([
      equipmentPdfAttachment(`${params.order.creditNoteNumber}.pdf`, pdf),
    ]),
  });
}
