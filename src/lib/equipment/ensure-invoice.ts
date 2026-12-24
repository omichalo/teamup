import type { Firestore } from "firebase-admin/firestore";
import { AUDIT_ACTIONS, logAuditAction } from "@/lib/auth/audit-logger";
import { shouldAutoIssueEquipmentInvoice } from "./invoice-issue";
import { resolveEquipmentInvoiceSnapshot } from "./invoice-snapshot";
import { sendEquipmentInvoiceEmail } from "./send-invoice-email";
import { assignEquipmentInvoiceNumber } from "./store-documents";
import {
  getEquipmentOrder,
  setEquipmentOrderInvoiceSnapshot,
} from "./store-orders";
import type { EquipmentOrder } from "./types";

export async function ensureEquipmentInvoiceIssued(params: {
  db: Firestore;
  order: EquipmentOrder;
  appBaseUrl: string;
  actorUid: string;
  sendEmail: boolean;
  force?: boolean;
}): Promise<EquipmentOrder> {
  const current =
    (await getEquipmentOrder(params.db, params.order.id)) ?? params.order;
  const alreadyIssued = Boolean(current.invoiceNumber);
  if (!params.force && !shouldAutoIssueEquipmentInvoice(current) && !alreadyIssued) {
    return current;
  }
  if (alreadyIssued && current.invoiceSnapshot && !params.sendEmail) {
    return current;
  }

  let next = current;
  if (alreadyIssued && !current.invoiceSnapshot) {
    const snapshot = resolveEquipmentInvoiceSnapshot(current);
    if (snapshot) {
      next = await setEquipmentOrderInvoiceSnapshot(
        params.db,
        current,
        snapshot
      );
    }
  }

  if (!alreadyIssued) {
    const assigned = await assignEquipmentInvoiceNumber(
      params.db,
      current.id
    );
    next = assigned.order;
    if (assigned.created) {
      logAuditAction(AUDIT_ACTIONS.EQUIPMENT_INVOICE_ISSUED, params.actorUid, {
        resource: "equipmentOrder",
        resourceId: next.id,
        details: { invoiceNumber: next.invoiceNumber },
        success: true,
      });
    }
  }

  if (params.sendEmail) {
    try {
      await sendEquipmentInvoiceEmail({
        order: next,
        appBaseUrl: params.appBaseUrl,
      });
    } catch (emailError) {
      console.error("[equipment] invoice email", emailError);
    }
  }

  return next;
}
