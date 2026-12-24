import {
  buildEquipmentInvoiceSnapshot,
  resolveEquipmentInvoiceSnapshot,
} from "./invoice-snapshot";
import type { EquipmentOrder } from "./types";

function order(patch: Partial<EquipmentOrder> = {}): EquipmentOrder {
  return {
    id: "ord",
    orderNumber: "EQ-20261223-80VL",
    beneficiaryRegistrationId: null,
    beneficiaryUid: "uid",
    beneficiaryName: "Camille Dupont",
    beneficiaryEmail: null,
    placedByUid: "uid",
    placedByRole: "player",
    placedByName: "Camille Dupont",
    lines: [
      {
        id: "l1",
        productId: "gtt45",
        variantId: "default",
        name: "GTT 45",
        variantLabel: "Noir",
        quantity: 2,
        unitPriceCents: 3036,
        reservedQty: 2,
        toOrderQty: 0,
        fulfilledFromStockQty: 0,
      },
    ],
    totalCents: 6072,
    status: "ready",
    paymentStatus: "unpaid",
    paymentMode: "pay_later",
    paymentMethod: null,
    invoiceNumber: "2026-MAT0277",
    invoiceIssuedAt: "2026-12-23T10:00:00.000Z",
    invoiceSnapshot: null,
    receiptNumber: null,
    receiptIssuedAt: null,
    paidAt: null,
    creditNoteNumber: null,
    creditNoteIssuedAt: null,
    stripeCheckoutSessionId: null,
    pickupSiteId: "villepreux",
    pickupSiteLabel: "Villepreux · Gymnase Alain Mimoun",
    notes: "",
    createdAt: "2026-12-23T09:00:00.000Z",
    updatedAt: "2026-12-23T10:00:00.000Z",
    ...patch,
  };
}

describe("equipment invoice snapshot", () => {
  it("freezes lines and ignores later payment status", () => {
    const unpaid = order();
    const snapshot = buildEquipmentInvoiceSnapshot({
      order: unpaid,
      invoiceNumber: "2026-MAT0277",
      issuedAt: "2026-12-23T10:00:00.000Z",
    });
    const paid = order({
      paymentStatus: "paid",
      paymentMethod: "card",
      invoiceSnapshot: snapshot,
      totalCents: 9999,
    });
    expect(resolveEquipmentInvoiceSnapshot(paid)?.totalCents).toBe(6072);
    expect(resolveEquipmentInvoiceSnapshot(paid)?.invoiceNumber).toBe(
      "2026-MAT0277"
    );
  });
});
