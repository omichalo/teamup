import { shouldIssueEquipmentCreditNote } from "./ensure-credit-note";
import { shouldIssueEquipmentReceipt } from "./ensure-receipt";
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

describe("equipment receipt and credit note issue", () => {
  it("issues a receipt once the order is paid", () => {
    expect(shouldIssueEquipmentReceipt(order({ paymentStatus: "paid" }))).toBe(
      true
    );
    expect(
      shouldIssueEquipmentReceipt(
        order({ paymentStatus: "paid", receiptNumber: "2026-RMT0001" })
      )
    ).toBe(false);
  });

  it("issues a credit note only after an invoiced order is cancelled", () => {
    expect(
      shouldIssueEquipmentCreditNote(
        order({ status: "cancelled", invoiceNumber: "2026-MAT0277" })
      )
    ).toBe(true);
    expect(
      shouldIssueEquipmentCreditNote(order({ status: "cancelled" }))
    ).toBe(false);
  });
});
