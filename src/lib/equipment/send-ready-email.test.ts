import { SQYPING_COLORS } from "@/lib/email/brand";
import { sendMail } from "@/lib/mailer";
import {
  equipmentReadyPaymentLine,
  sendEquipmentReadyEmail,
} from "./send-ready-email";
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
    status: "ready",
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

describe("equipment ready email", () => {
  beforeEach(() => {
    (sendMail as jest.Mock).mockReset();
  });

  it("asks for payment in exchange when the order is still unpaid", () => {
    expect(
      equipmentReadyPaymentLine({
        order: order({ paymentStatus: "unpaid" }),
        orderUrl: "https://teamup.test/o/1",
      })
    ).toContain("en échange de votre règlement");
  });

  it("does not ask for payment when the order is already paid", () => {
    expect(
      equipmentReadyPaymentLine({
        order: order({ paymentStatus: "paid" }),
        orderUrl: "https://teamup.test/o/1",
      })
    ).toBe("Le règlement est bien enregistré.");
  });

  it("sends a ready mail with the invoice attached", async () => {
    await sendEquipmentReadyEmail({
      order: order({}),
      appBaseUrl: "https://teamup.test",
    });
    expect(sendMail).toHaveBeenCalledTimes(1);
    const payload = (sendMail as jest.Mock).mock.calls[0][0] as {
      subject: string;
      html: string;
      attachments: Array<{ filename: string }>;
    };
    expect(payload.subject).toContain("prête à retirer");
    expect(payload.html).toContain("en échange de votre règlement");
    expect(payload.html).toContain(SQYPING_COLORS.primary.main);
    expect(payload.html).toContain("Voir la commande");
    expect(payload.attachments.some((item) => item.filename === "2026-MAT0281.pdf")).toBe(
      true
    );
  });
});
