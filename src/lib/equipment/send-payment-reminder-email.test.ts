import { SQYPING_COLORS } from "@/lib/email/brand";
import { sendMail } from "@/lib/mailer";
import {
  canRemindEquipmentPayment,
  equipmentPaymentReminderLead,
  sendEquipmentPaymentReminderEmail,
} from "./send-payment-reminder-email";
import type { EquipmentOrder } from "./types";

jest.mock("@/lib/mailer", () => ({ sendMail: jest.fn() }));
jest.mock("./build-invoice-pdf", () => ({
  buildEquipmentInvoicePdf: jest.fn(async () => Buffer.from("pdf")),
}));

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
    totalCents: 1270,
    status: "delivered",
    paymentStatus: "unpaid",
    paymentMode: "pay_later",
    paymentMethod: null,
    invoiceNumber: "2026-MAT0281",
    invoiceIssuedAt: "2026-12-24T00:00:00.000Z",
    invoiceSnapshot: {
      invoiceNumber: "2026-MAT0281",
      issuedAt: "2026-12-24T00:00:00.000Z",
      orderNumber: "EQ-1",
      beneficiaryName: "Alex",
      pickupSiteLabel: "Gymnase A",
      lines: [],
      totalCents: 1270,
    },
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
    updatedAt: "2026-12-24T00:00:00.000Z",
    ...partial,
  };
}

describe("equipment payment reminder email", () => {
  beforeEach(() => {
    (sendMail as jest.Mock).mockReset();
  });

  it("refuses paid, cancelled, or mail-less orders", () => {
    expect(canRemindEquipmentPayment(order({ paymentStatus: "paid" }))).toBe(
      "Cette commande est déjà réglée."
    );
    expect(canRemindEquipmentPayment(order({ status: "cancelled" }))).toBe(
      "Cette commande est annulée."
    );
    expect(canRemindEquipmentPayment(order({ beneficiaryEmail: null }))).toBe(
      "Pas d’adresse e-mail pour relancer cet adhérent."
    );
  });

  it("mentions the handover when the equipment was already delivered", () => {
    expect(equipmentPaymentReminderLead(order({ status: "delivered" }))).toContain(
      "vous a été remis"
    );
  });

  it("sends without attaching a missing invoice", async () => {
    await sendEquipmentPaymentReminderEmail({
      order: order({
        status: "submitted",
        invoiceNumber: null,
        invoiceIssuedAt: null,
        invoiceSnapshot: null,
      }),
      appBaseUrl: "https://teamup.test",
    });
    const payload = (sendMail as jest.Mock).mock.calls[0][0] as {
      attachments: Array<{ filename: string }>;
    };
    expect(
      payload.attachments.some((item) => item.filename.endsWith(".pdf"))
    ).toBe(false);
  });

  it("sends a charter reminder with the invoice attached", async () => {
    await sendEquipmentPaymentReminderEmail({
      order: order({}),
      appBaseUrl: "https://teamup.test",
    });
    expect(sendMail).toHaveBeenCalledTimes(1);
    const payload = (sendMail as jest.Mock).mock.calls[0][0] as {
      subject: string;
      html: string;
      attachments: Array<{ filename: string }>;
    };
    expect(payload.subject).toContain("Rappel de règlement");
    expect(payload.html).toContain(SQYPING_COLORS.primary.main);
    expect(payload.html).toContain("Voir la commande");
    expect(
      payload.attachments.some((item) => item.filename === "2026-MAT0281.pdf")
    ).toBe(true);
  });
});
