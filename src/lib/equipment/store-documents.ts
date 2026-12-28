import { FieldValue, type Firestore } from "firebase-admin/firestore";
import {
  EQUIPMENT_CREDIT_NOTE_COUNTERS_COLLECTION,
  EQUIPMENT_INVOICE_COUNTERS_COLLECTION,
  EQUIPMENT_ORDERS_COLLECTION,
  EQUIPMENT_RECEIPT_COUNTERS_COLLECTION,
} from "./collections";
import {
  EQUIPMENT_INVOICE_START_2026,
  formatEquipmentDocumentNumber,
  type EquipmentDocumentSeries,
} from "./document-numbers";
import { buildEquipmentInvoiceSnapshot } from "./invoice-snapshot";
import { serializeOrder } from "./serialize";
import type { EquipmentOrder } from "./types";

type AssignResult = { order: EquipmentOrder; created: boolean };

function counterFloor(series: EquipmentDocumentSeries, year: number): number {
  return series === "MAT" && year === 2026 ? EQUIPMENT_INVOICE_START_2026 : 0;
}

function counterCollection(series: EquipmentDocumentSeries): string {
  if (series === "MAT") return EQUIPMENT_INVOICE_COUNTERS_COLLECTION;
  if (series === "RMT") return EQUIPMENT_RECEIPT_COUNTERS_COLLECTION;
  return EQUIPMENT_CREDIT_NOTE_COUNTERS_COLLECTION;
}

async function assignYearlyNumber(params: {
  db: Firestore;
  orderId: string;
  series: EquipmentDocumentSeries;
  existingField: "invoiceNumber" | "receiptNumber" | "creditNoteNumber";
  canAssign: (order: EquipmentOrder) => boolean;
  extraFields: (
    order: EquipmentOrder,
    documentNumber: string,
    now: string
  ) => Record<string, unknown>;
}): Promise<AssignResult> {
  const year = new Date().getFullYear();
  const orderRef = params.db
    .collection(EQUIPMENT_ORDERS_COLLECTION)
    .doc(params.orderId);
  const counterRef = params.db
    .collection(counterCollection(params.series))
    .doc(String(year));

  const created = await params.db.runTransaction(async (tx) => {
    const orderSnap = await tx.get(orderRef);
    if (!orderSnap.exists) {
      throw new Error("Commande introuvable");
    }
    const order = serializeOrder(orderSnap.id, orderSnap.data() ?? {});
    const existing = order[params.existingField];
    if (existing) return false;
    if (!params.canAssign(order)) {
      throw new Error("Pièce comptable impossible pour cette commande");
    }
    const counterSnap = await tx.get(counterRef);
    const current =
      typeof counterSnap.data()?.sequence === "number"
        ? counterSnap.data()!.sequence
        : 0;
    const next = Math.max(current, counterFloor(params.series, year)) + 1;
    const documentNumber = formatEquipmentDocumentNumber(
      year,
      params.series,
      next
    );
    const now = new Date().toISOString();
    tx.set(counterRef, { sequence: next, year }, { merge: true });
    tx.set(
      orderRef,
      {
        ...params.extraFields(order, documentNumber, now),
        updatedAt: now,
        updatedAtServer: FieldValue.serverTimestamp(),
      },
      { merge: true }
    );
    return true;
  });

  const snap = await orderRef.get();
  if (!snap.exists) throw new Error("Commande introuvable");
  return {
    order: serializeOrder(snap.id, snap.data() ?? {}),
    created,
  };
}

export async function assignEquipmentInvoiceNumber(
  db: Firestore,
  orderId: string
): Promise<AssignResult> {
  return assignYearlyNumber({
    db,
    orderId,
    series: "MAT",
    existingField: "invoiceNumber",
    canAssign: (order) => order.status !== "cancelled" || order.paymentStatus === "paid",
    extraFields: (order, documentNumber, now) => ({
      invoiceNumber: documentNumber,
      invoiceIssuedAt: now,
      invoiceSnapshot: buildEquipmentInvoiceSnapshot({
        order,
        invoiceNumber: documentNumber,
        issuedAt: now,
      }),
    }),
  });
}

export async function assignEquipmentReceiptNumber(
  db: Firestore,
  orderId: string
): Promise<AssignResult> {
  return assignYearlyNumber({
    db,
    orderId,
    series: "RMT",
    existingField: "receiptNumber",
    canAssign: (order) => order.paymentStatus === "paid",
    extraFields: (order, documentNumber, now) => ({
      receiptNumber: documentNumber,
      receiptIssuedAt: now,
      paidAt: order.paidAt ?? now,
    }),
  });
}

export async function assignEquipmentCreditNoteNumber(
  db: Firestore,
  orderId: string
): Promise<AssignResult> {
  return assignYearlyNumber({
    db,
    orderId,
    series: "AVM",
    existingField: "creditNoteNumber",
    canAssign: (order) =>
      order.status === "cancelled" && Boolean(order.invoiceNumber),
    extraFields: (_order, documentNumber, now) => ({
      creditNoteNumber: documentNumber,
      creditNoteIssuedAt: now,
    }),
  });
}
