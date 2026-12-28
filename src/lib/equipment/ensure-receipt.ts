import type { Firestore } from "firebase-admin/firestore";
import { AUDIT_ACTIONS, logAuditAction } from "@/lib/auth/audit-logger";
import { sendEquipmentReceiptEmail } from "./send-invoice-email";
import { assignEquipmentReceiptNumber } from "./store-documents";
import { getEquipmentOrder } from "./store-orders";
import type { EquipmentOrder } from "./types";

export function shouldIssueEquipmentReceipt(order: EquipmentOrder): boolean {
  return order.paymentStatus === "paid" && !order.receiptNumber;
}

export async function ensureEquipmentReceiptIssued(params: {
  db: Firestore;
  order: EquipmentOrder;
  appBaseUrl: string;
  actorUid: string;
  sendEmail: boolean;
}): Promise<EquipmentOrder> {
  const current =
    (await getEquipmentOrder(params.db, params.order.id)) ?? params.order;
  if (current.paymentStatus !== "paid") return current;
  if (current.receiptNumber) return current;

  const assigned = await assignEquipmentReceiptNumber(params.db, current.id);
  const next = assigned.order;
  if (assigned.created) {
    logAuditAction(AUDIT_ACTIONS.EQUIPMENT_RECEIPT_ISSUED, params.actorUid, {
      resource: "equipmentOrder",
      resourceId: next.id,
      details: {
        receiptNumber: next.receiptNumber,
        invoiceNumber: next.invoiceNumber,
      },
      success: true,
    });
  }

  if (params.sendEmail && assigned.created) {
    try {
      await sendEquipmentReceiptEmail({
        order: next,
        appBaseUrl: params.appBaseUrl,
      });
    } catch (emailError) {
      console.error("[equipment] receipt email", emailError);
    }
  }

  return next;
}
