import { formatCentsAsEuros } from "@/lib/pricing/format";
import {
  drawPaymentDocFooter,
  drawPaymentDocHeader,
  drawPaymentDocLinesTable,
  PAYMENT_DOC_PAGE_MARGIN,
} from "@/lib/club-registration/payment-documents/pdf-kit-shared";
import { equipmentPdfDateLabel, renderEquipmentPdf } from "./pdf-buffer";
import type { EquipmentInvoiceSnapshot } from "./types";

export async function buildEquipmentInvoicePdf(
  snapshot: EquipmentInvoiceSnapshot
): Promise<Buffer> {
  return renderEquipmentPdf({
    title: `Facture ${snapshot.invoiceNumber}`,
    draw: (doc) => {
      const pickup = snapshot.pickupSiteLabel?.trim() || null;
      let y = drawPaymentDocHeader(doc, {
        documentTitle: "Facture matériel",
        documentNumber: snapshot.invoiceNumber,
        issuedAtLabel: equipmentPdfDateLabel(snapshot.issuedAt),
        partyLabel: "Adhérent",
        billToName: snapshot.beneficiaryName,
        billToExtraLines: [
          `Commande ${snapshot.orderNumber}`,
          ...(pickup ? [`Retrait : ${pickup}`] : []),
        ],
      });
      y = drawPaymentDocLinesTable(
        doc,
        y,
        snapshot.lines.map((line) => ({
          label: `${line.name} · ${line.variantLabel}`,
          amountCents: line.unitPriceCents * line.quantity,
          quantity: line.quantity,
        })),
        "Total",
        snapshot.totalCents
      );
      const pickupLine = pickup
        ? `Retrait à ${pickup}.`
        : "Retrait auprès de votre entraîneur.";
      doc
        .fontSize(10)
        .text(
          `Montant : ${formatCentsAsEuros(snapshot.totalCents)}. ${pickupLine}`,
          PAYMENT_DOC_PAGE_MARGIN,
          y + 16
        );
      doc
        .fontSize(9)
        .text(
          "Chèque à l’ordre de SQY Ping, numéro de facture au dos. Le reçu de paiement est un justificatif distinct.",
          PAYMENT_DOC_PAGE_MARGIN,
          doc.y + 8
        );
      drawPaymentDocFooter(
        doc,
        `Facture matériel club figée — ${pickupLine} Le reçu de paiement est un document distinct.`
      );
    },
  });
}
