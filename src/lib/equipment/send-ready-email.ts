import { escapeHtml } from "@/lib/email/escape-html";
import { sendMail } from "@/lib/mailer";
import { formatCentsAsEuros } from "@/lib/pricing/format";
import { buildEquipmentInvoicePdf } from "./build-invoice-pdf";
import {
  equipmentEmailAttachments,
  equipmentEmailHtml,
  equipmentEmailLink,
  equipmentPdfAttachment,
} from "./email-layout";
import { resolveEquipmentInvoiceSnapshot } from "./invoice-snapshot";
import { equipmentPickupPlaceLabel } from "./pickup-copy";
import type { EquipmentOrder } from "./types";

function pickupReadyLine(order: EquipmentOrder): string {
  const pickup = equipmentPickupPlaceLabel(order);
  return pickup
    ? `Le matériel est disponible à ${escapeHtml(pickup)}.`
    : "Le matériel est disponible auprès de votre entraîneur.";
}

export function equipmentReadyPaymentLine(params: {
  order: EquipmentOrder;
  orderUrl: string;
}): string {
  if (params.order.paymentStatus === "paid") {
    return "Le règlement est bien enregistré.";
  }
  return `La remise se fait en échange de votre règlement. Pour payer par carte, ouvrez ${equipmentEmailLink(params.orderUrl, "votre commande TeamUp")}. Vous pouvez aussi remettre un chèque ou des espèces au club, avec le numéro de facture.`;
}

export async function sendEquipmentReadyEmail(params: {
  order: EquipmentOrder;
  appBaseUrl: string;
}): Promise<void> {
  const to = params.order.beneficiaryEmail;
  const snapshot = resolveEquipmentInvoiceSnapshot(params.order);
  if (!to || !snapshot) return;
  const pdf = await buildEquipmentInvoicePdf(snapshot);
  const orderUrl = `${params.appBaseUrl}/club/materiel/commandes/${params.order.id}`;
  const amount = formatCentsAsEuros(snapshot.totalCents);
  await sendMail({
    to,
    subject: `Votre commande matériel ${params.order.orderNumber} est prête à retirer — SQY Ping`,
    html: equipmentEmailHtml({
      title: "Commande prête à retirer",
      greetingName: params.order.beneficiaryName,
      paragraphs: [
        `Votre commande matériel <strong>${escapeHtml(params.order.orderNumber)}</strong> est prête à retirer.`,
        pickupReadyLine(params.order),
        `La facture <strong>${escapeHtml(snapshot.invoiceNumber)}</strong> est jointe (${escapeHtml(amount)}).`,
        equipmentReadyPaymentLine({ order: params.order, orderUrl }),
      ],
      appOrigin: params.appBaseUrl,
      orderUrl,
      preheader: `Commande ${params.order.orderNumber} prête à retirer.`,
    }),
    text: `Commande ${params.order.orderNumber} prête à retirer. Facture ${snapshot.invoiceNumber}, ${amount}. ${orderUrl}`,
    attachments: equipmentEmailAttachments([
      equipmentPdfAttachment(`${snapshot.invoiceNumber}.pdf`, pdf),
    ]),
  });
}
