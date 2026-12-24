import { escapeHtml } from "@/lib/email/escape-html";
import { sendMail } from "@/lib/mailer";
import { formatCentsAsEuros } from "@/lib/pricing/format";
import { buildEquipmentInvoicePdf } from "./build-invoice-pdf";
import { buildEquipmentReceiptPdf } from "./build-receipt-pdf";
import {
  equipmentEmailAttachments,
  equipmentEmailHtml,
  equipmentPdfAttachment,
} from "./email-layout";
import { resolveEquipmentInvoiceSnapshot } from "./invoice-snapshot";
import { equipmentPickupPlaceLabel } from "./pickup-copy";
import type { EquipmentOrder } from "./types";

function orderUrl(appBaseUrl: string, order: EquipmentOrder): string {
  return `${appBaseUrl}/club/materiel/commandes/${order.id}`;
}

function availabilityLine(order: EquipmentOrder): string {
  const pickup = equipmentPickupPlaceLabel(order);
  const ready = order.status === "ready" || order.status === "delivered";
  if (pickup) {
    return ready
      ? `Le matériel est disponible à ${escapeHtml(pickup)}.`
      : `Le retrait se fera à ${escapeHtml(pickup)}.`;
  }
  return ready
    ? "Le matériel est disponible auprès de votre entraîneur."
    : "Le retrait se fera auprès de votre entraîneur.";
}

export async function sendEquipmentInvoiceEmail(params: {
  order: EquipmentOrder;
  appBaseUrl: string;
}): Promise<void> {
  const to = params.order.beneficiaryEmail;
  const snapshot = resolveEquipmentInvoiceSnapshot(params.order);
  if (!to || !snapshot) return;
  const pdf = await buildEquipmentInvoicePdf(snapshot);
  const payUrl = orderUrl(params.appBaseUrl, params.order);
  const amount = formatCentsAsEuros(snapshot.totalCents);
  const unpaid = params.order.paymentStatus !== "paid";
  await sendMail({
    to,
    subject: `Facture matériel ${snapshot.invoiceNumber} — SQY Ping`,
    html: equipmentEmailHtml({
      title: "Facture matériel",
      greetingName: params.order.beneficiaryName,
      paragraphs: [
        `Voici la facture <strong>${escapeHtml(snapshot.invoiceNumber)}</strong> de votre commande matériel <strong>${escapeHtml(params.order.orderNumber)}</strong> (${escapeHtml(amount)}). Le PDF est joint.`,
        availabilityLine(params.order),
        unpaid
          ? "Pour régler, ouvrez votre commande (carte bancaire) ou remettez un chèque / des espèces au club, avec le numéro de facture."
          : "Le règlement est bien enregistré. Le reçu de paiement vous est envoyé séparément s’il n’est pas joint.",
      ],
      appOrigin: params.appBaseUrl,
      orderUrl: payUrl,
      preheader: `Facture ${snapshot.invoiceNumber} pour la commande ${params.order.orderNumber}.`,
    }),
    text: `Commande ${params.order.orderNumber}, facture ${snapshot.invoiceNumber}, ${amount}. ${payUrl}`,
    attachments: equipmentEmailAttachments([
      equipmentPdfAttachment(`${snapshot.invoiceNumber}.pdf`, pdf),
    ]),
  });
}

export async function sendEquipmentReceiptEmail(params: {
  order: EquipmentOrder;
  appBaseUrl: string;
}): Promise<void> {
  const to = params.order.beneficiaryEmail;
  if (!to || !params.order.receiptNumber) return;
  const pdf = await buildEquipmentReceiptPdf(params.order);
  const payUrl = orderUrl(params.appBaseUrl, params.order);
  const amount = formatCentsAsEuros(params.order.totalCents);
  await sendMail({
    to,
    subject: `Reçu matériel ${params.order.receiptNumber} — SQY Ping`,
    html: equipmentEmailHtml({
      title: "Reçu matériel",
      greetingName: params.order.beneficiaryName,
      paragraphs: [
        `Votre règlement de ${escapeHtml(amount)} pour la commande <strong>${escapeHtml(params.order.orderNumber)}</strong> est enregistré.`,
        `Le reçu <strong>${escapeHtml(params.order.receiptNumber)}</strong> est joint.${
          params.order.invoiceNumber
            ? ` La facture ${escapeHtml(params.order.invoiceNumber)} reste inchangée.`
            : ""
        }`,
      ],
      appOrigin: params.appBaseUrl,
      orderUrl: payUrl,
      preheader: `Reçu ${params.order.receiptNumber} pour la commande ${params.order.orderNumber}.`,
    }),
    text: `Reçu ${params.order.receiptNumber}, commande ${params.order.orderNumber}, ${amount}. ${payUrl}`,
    attachments: equipmentEmailAttachments([
      equipmentPdfAttachment(`${params.order.receiptNumber}.pdf`, pdf),
    ]),
  });
}

export async function sendEquipmentPaidDocumentsEmail(params: {
  order: EquipmentOrder;
  appBaseUrl: string;
}): Promise<void> {
  const to = params.order.beneficiaryEmail;
  const snapshot = resolveEquipmentInvoiceSnapshot(params.order);
  if (!to || !snapshot || !params.order.receiptNumber) return;
  const [invoicePdf, receiptPdf] = await Promise.all([
    buildEquipmentInvoicePdf(snapshot),
    buildEquipmentReceiptPdf(params.order),
  ]);
  const payUrl = orderUrl(params.appBaseUrl, params.order);
  const amount = formatCentsAsEuros(snapshot.totalCents);
  await sendMail({
    to,
    subject: `Facture ${snapshot.invoiceNumber} et reçu ${params.order.receiptNumber} — SQY Ping`,
    html: equipmentEmailHtml({
      title: "Facture et reçu matériel",
      greetingName: params.order.beneficiaryName,
      paragraphs: [
        `Votre règlement de ${escapeHtml(amount)} pour la commande <strong>${escapeHtml(params.order.orderNumber)}</strong> est enregistré.`,
        `La facture <strong>${escapeHtml(snapshot.invoiceNumber)}</strong> et le reçu <strong>${escapeHtml(params.order.receiptNumber)}</strong> sont joints.`,
        availabilityLine(params.order),
      ],
      appOrigin: params.appBaseUrl,
      orderUrl: payUrl,
      preheader: `Facture ${snapshot.invoiceNumber} et reçu ${params.order.receiptNumber}.`,
    }),
    text: `Facture ${snapshot.invoiceNumber}, reçu ${params.order.receiptNumber}, ${amount}. ${payUrl}`,
    attachments: equipmentEmailAttachments([
      equipmentPdfAttachment(`${snapshot.invoiceNumber}.pdf`, invoicePdf),
      equipmentPdfAttachment(`${params.order.receiptNumber}.pdf`, receiptPdf),
    ]),
  });
}
