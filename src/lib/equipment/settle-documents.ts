import type { Firestore } from "firebase-admin/firestore";
import { ensureEquipmentCreditNoteIssued } from "./ensure-credit-note";
import { ensureEquipmentInvoiceIssued } from "./ensure-invoice";
import { ensureEquipmentReceiptIssued } from "./ensure-receipt";
import { shouldAutoIssueEquipmentInvoice } from "./invoice-issue";
import { sendEquipmentCreditNoteEmail } from "./send-credit-note-email";
import {
  sendEquipmentInvoiceEmail,
  sendEquipmentPaidDocumentsEmail,
  sendEquipmentReceiptEmail,
} from "./send-invoice-email";
import { sendEquipmentReadyEmail } from "./send-ready-email";
import { getEquipmentOrder } from "./store-orders";
import type { EquipmentOrder } from "./types";

export async function settleEquipmentOrderDocuments(params: {
  db: Firestore;
  order: EquipmentOrder;
  appBaseUrl: string;
  actorUid: string;
  sendEmail: boolean;
  notifyReady?: boolean;
}): Promise<EquipmentOrder> {
  let current =
    (await getEquipmentOrder(params.db, params.order.id)) ?? params.order;
  const hadInvoice = Boolean(current.invoiceNumber);
  const hadReceipt = Boolean(current.receiptNumber);
  const hadCreditNote = Boolean(current.creditNoteNumber);

  if (hadInvoice || shouldAutoIssueEquipmentInvoice(current)) {
    current = await ensureEquipmentInvoiceIssued({
      db: params.db,
      order: current,
      appBaseUrl: params.appBaseUrl,
      actorUid: params.actorUid,
      sendEmail: false,
    });
  }

  if (current.paymentStatus === "paid") {
    current = await ensureEquipmentReceiptIssued({
      db: params.db,
      order: current,
      appBaseUrl: params.appBaseUrl,
      actorUid: params.actorUid,
      sendEmail: false,
    });
  }

  if (current.status === "cancelled") {
    current = await ensureEquipmentCreditNoteIssued({
      db: params.db,
      order: current,
      appBaseUrl: params.appBaseUrl,
      actorUid: params.actorUid,
      sendEmail: false,
    });
  }

  if (!params.sendEmail) return current;

  const invoiceNew = !hadInvoice && Boolean(current.invoiceNumber);
  const receiptNew = !hadReceipt && Boolean(current.receiptNumber);
  const creditNew = !hadCreditNote && Boolean(current.creditNoteNumber);

  try {
    if (params.notifyReady && current.status === "ready") {
      await sendEquipmentReadyEmail({
        order: current,
        appBaseUrl: params.appBaseUrl,
      });
    } else if (invoiceNew && receiptNew) {
      await sendEquipmentPaidDocumentsEmail({
        order: current,
        appBaseUrl: params.appBaseUrl,
      });
    } else if (invoiceNew) {
      await sendEquipmentInvoiceEmail({
        order: current,
        appBaseUrl: params.appBaseUrl,
      });
    } else if (receiptNew) {
      await sendEquipmentReceiptEmail({
        order: current,
        appBaseUrl: params.appBaseUrl,
      });
    }
    if (creditNew) {
      await sendEquipmentCreditNoteEmail({
        order: current,
        appBaseUrl: params.appBaseUrl,
      });
    }
  } catch (emailError) {
    console.error("[equipment] document email", emailError);
  }

  return current;
}
