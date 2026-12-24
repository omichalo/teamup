import {
  assertPaymentDocFontsExist,
  PAYMENT_DOC_PAGE_MARGIN,
  registerPaymentDocFonts,
} from "@/lib/club-registration/payment-documents/pdf-kit-shared";
import { CLUB_PAYMENT_DOCUMENT_IDENTITY } from "@/lib/club-registration/payment-documents/club-document-identity";

export async function renderEquipmentPdf(params: {
  title: string;
  draw: (doc: PDFKit.PDFDocument) => void;
}): Promise<Buffer> {
  assertPaymentDocFontsExist();
  const { default: PDFDocument } = await import("pdfkit");

  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({
      size: "A4",
      margin: PAYMENT_DOC_PAGE_MARGIN,
      info: {
        Title: params.title,
        Author: CLUB_PAYMENT_DOCUMENT_IDENTITY.legalName,
      },
    });
    registerPaymentDocFonts(doc);
    const chunks: Buffer[] = [];
    doc.on("data", (chunk: Buffer) => chunks.push(chunk));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);
    try {
      params.draw(doc);
      doc.end();
    } catch (error) {
      reject(error);
    }
  });
}

export function equipmentPdfDateLabel(iso: string): string {
  return new Date(iso).toLocaleDateString("fr-FR");
}
