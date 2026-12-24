import { escapeHtml } from "@/lib/email/escape-html";
import { sendMail } from "@/lib/mailer";
import { formatCentsAsEuros } from "@/lib/pricing/format";
import { buildEquipmentInvoicePdf } from "./build-invoice-pdf";
import {
  equipmentEmailAttachments,
  equipmentEmailHtml,
  equipmentPdfAttachment,
} from "./email-layout";
import { resolveEquipmentInvoiceSnapshot } from "./invoice-snapshot";
import type { EquipmentOrder } from "./types";

export function canRemindEquipmentPayment(
  order: Pick<EquipmentOrder, "paymentStatus" | "status" | "beneficiaryEmail">
): string | null {
  if (order.status === "cancelled" || order.paymentStatus === "cancelled") {
    return "Cette commande est annulée.";
  }
  if (order.paymentStatus === "paid") {
    return "Cette commande est déjà réglée.";
  }
  if (!order.beneficiaryEmail) {
    return "Pas d’adresse e-mail pour relancer cet adhérent.";
  }
  return null;
}

export function equipmentPaymentReminderLead(order: EquipmentOrder): string {
  const amount = formatCentsAsEuros(order.totalCents);
  if (order.status === "delivered") {
    return `Le matériel de la commande <strong>${escapeHtml(order.orderNumber)}</strong> vous a été remis. Le règlement de ${escapeHtml(amount)} n’est pas encore enregistré.`;
  }
  return `Le règlement de ${escapeHtml(amount)} pour la commande matériel <strong>${escapeHtml(order.orderNumber)}</strong> n’est pas encore enregistré.`;
}

export async function sendEquipmentPaymentReminderEmail(params: {
  order: EquipmentOrder;
  appBaseUrl: string;
}): Promise<void> {
  const block = canRemindEquipmentPayment(params.order);
  if (block) {
    throw new Error(block);
  }
  const to = params.order.beneficiaryEmail;
  if (!to) {
    throw new Error("Pas d’adresse e-mail pour relancer cet adhérent.");
  }
  const orderUrl = `${params.appBaseUrl}/club/materiel/commandes/${params.order.id}`;
  const snapshot = resolveEquipmentInvoiceSnapshot(params.order);
  const pdfs = snapshot
    ? [
        equipmentPdfAttachment(
          `${snapshot.invoiceNumber}.pdf`,
          await buildEquipmentInvoicePdf(snapshot)
        ),
      ]
    : [];
  const paragraphs = [
    equipmentPaymentReminderLead(params.order),
    snapshot
      ? `La facture <strong>${escapeHtml(snapshot.invoiceNumber)}</strong> est jointe.`
      : "Vous pouvez régler par carte depuis votre commande, ou remettre un chèque / des espèces au club.",
    snapshot
      ? "Pour payer par carte, ouvrez votre commande. Vous pouvez aussi remettre un chèque ou des espèces au club, avec le numéro de facture."
      : "",
  ].filter(Boolean);

  await sendMail({
    to,
    subject: `Rappel de règlement matériel ${params.order.orderNumber} — SQY Ping`,
    html: equipmentEmailHtml({
      title: "Rappel de règlement",
      greetingName: params.order.beneficiaryName,
      paragraphs,
      appOrigin: params.appBaseUrl,
      orderUrl,
      preheader: `Règlement en attente pour la commande ${params.order.orderNumber}.`,
      noticeHtml:
        "<p style=\"margin: 0; font-size: 14px; line-height: 1.6;\">Merci de régulariser dès que possible.</p>",
      noticeVariant: "warning",
    }),
    text: `Rappel de règlement pour la commande ${params.order.orderNumber}, ${formatCentsAsEuros(params.order.totalCents)}. ${orderUrl}`,
    attachments: equipmentEmailAttachments(pdfs),
  });
}
