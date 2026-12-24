import { escapeHtml } from "@/lib/email/escape-html";
import { sendMail } from "@/lib/mailer";
import { formatCentsAsEuros } from "@/lib/pricing/format";
import { equipmentEmailAttachments, equipmentEmailHtml } from "./email-layout";
import { equipmentOrderConfirmationPayLine } from "./payment-copy";
import { equipmentPickupPlaceLabel } from "./pickup-copy";
import type { EquipmentOrder } from "./types";

export async function sendEquipmentOrderConfirmationEmail(params: {
  order: EquipmentOrder;
  appBaseUrl: string;
}): Promise<void> {
  const to = params.order.beneficiaryEmail;
  if (!to) return;
  const amount = formatCentsAsEuros(params.order.totalCents);
  const pickup = equipmentPickupPlaceLabel(params.order);
  const orderUrl = `${params.appBaseUrl}/club/materiel/commandes/${params.order.id}`;
  const pickupLine = pickup
    ? `Le retrait se fera à ${pickup}.`
    : "Le retrait se fera auprès de votre entraîneur.";
  const payLine = equipmentOrderConfirmationPayLine({
    order: params.order,
    orderUrl,
  });
  await sendMail({
    to,
    subject: `Commande matériel ${params.order.orderNumber} — SQY Ping`,
    html: equipmentEmailHtml({
      title: "Commande matériel enregistrée",
      greetingName: params.order.beneficiaryName,
      paragraphs: [
        `Votre commande matériel <strong>${escapeHtml(params.order.orderNumber)}</strong> est enregistrée (${escapeHtml(amount)}).`,
        pickup ? `Le retrait se fera à ${escapeHtml(pickup)}.` : pickupLine,
        payLine,
      ],
      appOrigin: params.appBaseUrl,
      orderUrl,
      preheader: `Commande ${params.order.orderNumber} enregistrée.`,
    }),
    text: `Commande ${params.order.orderNumber}, ${amount}. ${pickupLine} ${orderUrl}`,
    attachments: equipmentEmailAttachments([]),
  });
}
