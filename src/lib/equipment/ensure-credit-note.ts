import type { Firestore } from "firebase-admin/firestore";
import { AUDIT_ACTIONS, logAuditAction } from "@/lib/auth/audit-logger";
import { sendEquipmentCreditNoteEmail } from "./send-credit-note-email";
import { assignEquipmentCreditNoteNumber } from "./store-documents";
import { getEquipmentOrder } from "./store-orders";
import type { EquipmentOrder } from "./types";

export function shouldIssueEquipmentCreditNote(order: EquipmentOrder): boolean {
  return (
    order.status === "cancelled" &&
    Boolean(order.invoiceNumber) &&
    !order.creditNoteNumber
  );
}

export async function ensureEquipmentCreditNoteIssued(params: {
  db: Firestore;
  order: EquipmentOrder;
  appBaseUrl: string;
  actorUid: string;
  sendEmail: boolean;
}): Promise<EquipmentOrder> {
  const current =
    (await getEquipmentOrder(params.db, params.order.id)) ?? params.order;
  if (current.creditNoteNumber) return current;
  if (!shouldIssueEquipmentCreditNote(current)) return current;

  const assigned = await assignEquipmentCreditNoteNumber(
    params.db,
    current.id
  );
  const next = assigned.order;
  if (assigned.created) {
    logAuditAction(AUDIT_ACTIONS.EQUIPMENT_CREDIT_NOTE_ISSUED, params.actorUid, {
      resource: "equipmentOrder",
      resourceId: next.id,
      details: {
        creditNoteNumber: next.creditNoteNumber,
        invoiceNumber: next.invoiceNumber,
      },
      success: true,
    });
  }

  if (params.sendEmail && assigned.created) {
    try {
      await sendEquipmentCreditNoteEmail({
        order: next,
        appBaseUrl: params.appBaseUrl,
      });
    } catch (emailError) {
      console.error("[equipment] credit note email", emailError);
    }
  }

  return next;
}
