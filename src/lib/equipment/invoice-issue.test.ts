import { shouldAutoIssueEquipmentInvoice } from "./invoice-issue";
import type { EquipmentOrder } from "./types";

function order(patch: Partial<EquipmentOrder>): EquipmentOrder {
  return {
    id: "ord",
    orderNumber: "EQ-1",
    beneficiaryRegistrationId: null,
    beneficiaryUid: "uid",
    beneficiaryName: "Test",
    beneficiaryEmail: null,
    placedByUid: "uid",
    placedByRole: "player",
    placedByName: "Test",
    lines: [],
    totalCents: 1000,
    status: "submitted",
    paymentStatus: "unpaid",
    paymentMode: "pay_later",
    paymentMethod: null,
    invoiceNumber: null,
    invoiceIssuedAt: null,
    invoiceSnapshot: null,
    receiptNumber: null,
    receiptIssuedAt: null,
    paidAt: null,
    creditNoteNumber: null,
    creditNoteIssuedAt: null,
    stripeCheckoutSessionId: null,
    pickupSiteId: "voisins",
    pickupSiteLabel: "Voisins-le-Bretonneux",
    notes: "",
    createdAt: "2026-12-23T00:00:00.000Z",
    updatedAt: "2026-12-23T00:00:00.000Z",
    ...patch,
  };
}

describe("equipment invoice auto issue", () => {
  it("issues when the order is paid", () => {
    expect(
      shouldAutoIssueEquipmentInvoice(order({ paymentStatus: "paid" }))
    ).toBe(true);
  });

  it("issues a pay-later order once it is ready", () => {
    expect(shouldAutoIssueEquipmentInvoice(order({ status: "ready" }))).toBe(
      true
    );
  });

  it("waits while a pay-later order is still being prepared", () => {
    expect(
      shouldAutoIssueEquipmentInvoice(order({ status: "preparing" }))
    ).toBe(false);
  });

  it("issues accounting documents for a late payment on a cancelled order", () => {
    expect(shouldAutoIssueEquipmentInvoice(order({ status: "cancelled", paymentStatus: "paid" }))).toBe(true);
    expect(shouldAutoIssueEquipmentInvoice(order({ status: "cancelled", paymentStatus: "cancelled" }))).toBe(false);
  });

  it("does not reissue an existing invoice", () => {
    expect(
      shouldAutoIssueEquipmentInvoice(
        order({ paymentStatus: "paid", invoiceNumber: "2026-MAT0276" })
      )
    ).toBe(false);
  });
});
