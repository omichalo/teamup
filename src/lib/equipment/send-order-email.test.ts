import { SQYPING_COLORS } from "@/lib/email/brand";
import { sendMail } from "@/lib/mailer";
import { sendEquipmentOrderConfirmationEmail } from "./send-order-email";
import type { EquipmentOrder } from "./types";

jest.mock("@/lib/mailer", () => ({ sendMail: jest.fn() }));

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

describe("equipment order confirmation email", () => {
  beforeEach(() => {
    (sendMail as jest.Mock).mockReset();
  });

  it("sends the confirmation mail when the member pays by card now", async () => {
    await sendEquipmentOrderConfirmationEmail({
      order: order({ paymentMode: "pay_now" }),
      appBaseUrl: "https://teamup.test",
    });
    expect(sendMail).toHaveBeenCalledTimes(1);
    expect((sendMail as jest.Mock).mock.calls[0][0].html).toContain(
      "paiement par carte"
    );
  });

  it("sends the confirmation mail for another payment method", async () => {
    await sendEquipmentOrderConfirmationEmail({
      order: order({ paymentMode: "pay_later" }),
      appBaseUrl: "https://teamup.test",
    });
    expect(sendMail).toHaveBeenCalledTimes(1);
    const html = (sendMail as jest.Mock).mock.calls[0][0].html as string;
    expect(html).toContain("chèque ou espèces");
    expect(html).toContain("votre commande TeamUp");
    expect(html).toContain(SQYPING_COLORS.primary.main);
    expect(html).toContain("Voir la commande");
  });

  it("sends the confirmation mail when staff orders for a member", async () => {
    await sendEquipmentOrderConfirmationEmail({
      order: order({
        paymentMode: "pay_later",
        beneficiaryRegistrationId: "reg_1",
        placedByUid: "coach_1",
        placedByRole: "coach",
      }),
      appBaseUrl: "https://teamup.test",
    });
    expect(sendMail).toHaveBeenCalledTimes(1);
    expect((sendMail as jest.Mock).mock.calls[0][0].html).toContain("depuis");
  });
});
