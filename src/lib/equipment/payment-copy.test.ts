import { equipmentOrderConfirmationPayLine, equipmentUnpaidOrderCopy } from "./payment-copy";
import type { EquipmentOrder } from "./types";

function order(partial: Partial<EquipmentOrder>): EquipmentOrder {
  return {
    id: "ord_1",
    orderNumber: "EQ-1",
    beneficiaryRegistrationId: null,
    beneficiaryUid: "u1",
    beneficiaryName: "Alex",
    beneficiaryEmail: "alex@example.com",
    placedByUid: "u1",
    placedByRole: "player",
    placedByName: "Alex",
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
    pickupSiteId: "gym-a",
    pickupSiteLabel: "Gymnase A",
    notes: "",
    createdAt: "2026-12-23T10:00:00.000Z",
    updatedAt: "2026-12-23T10:00:00.000Z",
    ...partial,
  };
}

describe("equipment payment copy", () => {
  it("never talks about paying later", () => {
    const self = equipmentUnpaidOrderCopy({
      order: order({}),
      canPayByCard: true,
    });
    const staff = equipmentUnpaidOrderCopy({
      order: order({
        beneficiaryRegistrationId: "reg_1",
        beneficiaryName: "Léa",
        placedByUid: "coach_1",
        placedByRole: "coach",
      }),
      canPayByCard: false,
    });
    expect(self).not.toMatch(/plus tard/i);
    expect(staff).toContain("Léa");
    expect(staff).not.toMatch(/plus tard/i);
  });

  it("adapts the confirmation mail to other method or staff order", () => {
    expect(
      equipmentOrderConfirmationPayLine({
        order: order({ paymentMode: "pay_later" }),
        orderUrl: "https://teamup.test/o/1",
      })
    ).toContain("chèque ou espèces");
    expect(
      equipmentOrderConfirmationPayLine({
        order: order({
          beneficiaryRegistrationId: "reg_1",
          placedByRole: "secretary",
          placedByUid: "sec_1",
        }),
        orderUrl: "https://teamup.test/o/1",
      })
    ).toContain("depuis");
    expect(
      equipmentOrderConfirmationPayLine({
        order: order({ paymentMode: "pay_now" }),
        orderUrl: "https://teamup.test/o/1",
      })
    ).toContain("paiement par carte");
  });
});
