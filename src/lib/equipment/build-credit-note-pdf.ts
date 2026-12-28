import { formatCentsAsEuros } from "@/lib/pricing/format";
import {
  drawPaymentDocFooter,
  drawPaymentDocHeader,
  drawPaymentDocLinesTable,
  PAYMENT_DOC_FONT_REGULAR,
  PAYMENT_DOC_PAGE_MARGIN,
} from "@/lib/club-registration/payment-documents/pdf-kit-shared";
import { resolveEquipmentInvoiceSnapshot } from "./invoice-snapshot";
import { equipmentPdfDateLabel, renderEquipmentPdf } from "./pdf-buffer";
import type { EquipmentOrder } from "./types";

export async function buildEquipmentCreditNotePdf(
  order: EquipmentOrder
): Promise<Buffer> {
  if (!order.creditNoteNumber) {
    throw new Error("Avoir non émis");
  }
  const snapshot = resolveEquipmentInvoiceSnapshot(order);
  if (!snapshot) {
    throw new Error("Facture d’origine introuvable");
  }
  const creditNoteNumber = order.creditNoteNumber;
  const issuedAt = order.creditNoteIssuedAt ?? order.updatedAt;

  return renderEquipmentPdf({
    title: `Avoir ${creditNoteNumber}`,
    draw: (doc) => {
      let y = drawPaymentDocHeader(doc, {
        documentTitle: "Avoir matériel",
        documentNumber: creditNoteNumber,
        issuedAtLabel: equipmentPdfDateLabel(issuedAt),
        partyLabel: "Adhérent",
        billToName: snapshot.beneficiaryName,
        billToExtraLines: [
          `Commande ${snapshot.orderNumber}`,
          `Facture d’origine ${snapshot.invoiceNumber}`,
        ],
      });
      y = drawPaymentDocLinesTable(
        doc,
        y,
        snapshot.lines.map((line) => ({
          label: `${line.name} · ${line.variantLabel}`,
          amountCents: -(line.unitPriceCents * line.quantity),
          quantity: line.quantity,
        })),
        "Total avoir",
        -snapshot.totalCents
      );
      doc
        .font(PAYMENT_DOC_FONT_REGULAR)
        .fontSize(9)
        .fillColor("#4A5568")
        .text(
          `Motif : annulation de la commande ${snapshot.orderNumber}. Montant : ${formatCentsAsEuros(snapshot.totalCents)}.`,
          PAYMENT_DOC_PAGE_MARGIN,
          y + 12
        );
      drawPaymentDocFooter(
        doc,
        "Avoir matériel figé. La facture d’origine n’est pas réécrite."
      );
    },
  });
}
