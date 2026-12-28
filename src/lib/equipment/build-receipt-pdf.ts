import { formatCentsAsEuros } from "@/lib/pricing/format";
import {
  drawPaymentDocFooter,
  drawPaymentDocHeader,
  drawPaymentDocKeyValueBlock,
  PAYMENT_DOC_FONT_BOLD,
  PAYMENT_DOC_FONT_REGULAR,
  PAYMENT_DOC_PAGE_MARGIN,
} from "@/lib/club-registration/payment-documents/pdf-kit-shared";
import { CLUB_PAYMENT_DOCUMENT_IDENTITY } from "@/lib/club-registration/payment-documents/club-document-identity";
import { equipmentPdfDateLabel, renderEquipmentPdf } from "./pdf-buffer";
import {
  EQUIPMENT_PAYMENT_METHOD_LABELS,
  type EquipmentOrder,
} from "./types";

export async function buildEquipmentReceiptPdf(
  order: EquipmentOrder
): Promise<Buffer> {
  if (!order.receiptNumber) {
    throw new Error("Reçu non émis");
  }
  if (order.paymentStatus !== "paid") {
    throw new Error("Aucun encaissement à justifier");
  }
  const receiptNumber = order.receiptNumber;
  const issuedAt = order.receiptIssuedAt ?? order.paidAt ?? order.updatedAt;
  const paidAt = order.paidAt ?? issuedAt;
  const methodLabel = order.paymentMethod
    ? EQUIPMENT_PAYMENT_METHOD_LABELS[order.paymentMethod]
    : "Règlement";

  return renderEquipmentPdf({
    title: `Reçu ${receiptNumber}`,
    draw: (doc) => {
      let y = drawPaymentDocHeader(doc, {
        documentTitle: "Reçu matériel",
        documentNumber: receiptNumber,
        issuedAtLabel: equipmentPdfDateLabel(issuedAt),
        partyLabel: "Adhérent",
        billToName: order.beneficiaryName,
        billToExtraLines: [
          `Commande ${order.orderNumber}`,
          ...(order.invoiceNumber ? [`Facture ${order.invoiceNumber}`] : []),
        ],
      });

      doc
        .font(PAYMENT_DOC_FONT_BOLD)
        .fontSize(11)
        .fillColor(CLUB_PAYMENT_DOCUMENT_IDENTITY.primaryColor)
        .text("Encaissement", PAYMENT_DOC_PAGE_MARGIN, y);
      y = doc.y + 8;

      doc
        .font(PAYMENT_DOC_FONT_REGULAR)
        .fontSize(9)
        .fillColor("#1f2233")
        .text(
          `${equipmentPdfDateLabel(paidAt)} — ${methodLabel}`,
          PAYMENT_DOC_PAGE_MARGIN,
          y,
          { width: 360 }
        );
      y = Math.max(doc.y, y) + 14;

      y = drawPaymentDocKeyValueBlock(doc, y, [
        {
          label: "Montant reçu",
          value: formatCentsAsEuros(order.totalCents),
          emphasize: true,
          color: "#1B7F3A",
        },
        {
          label: "Total facturé (matériel)",
          value: formatCentsAsEuros(
            order.invoiceSnapshot?.totalCents ?? order.totalCents
          ),
        },
      ]);

      doc.y = y;
      drawPaymentDocFooter(
        doc,
        "Pièce comptable d'encaissement matériel. La facture est un document distinct."
      );
    },
  });
}
