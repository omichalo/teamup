import type { EquipmentOrder } from "./types";
import { reconcileEquipmentOrderStripePayment } from "./confirm-stripe-checkout";
import { retrieveCheckoutSession } from "@/lib/stripe/checkout-session";
import { applyEquipmentStripePaid } from "./apply-stripe-paid";
import { getEquipmentOrder } from "./store-orders";
import { settleEquipmentOrderDocuments } from "./settle-documents";

jest.mock("@/lib/stripe/checkout-session", () => {
  const actual = jest.requireActual("@/lib/stripe/checkout-session");
  return {
    ...actual,
    retrieveCheckoutSession: jest.fn(),
  };
});

jest.mock("./apply-stripe-paid", () => ({
  applyEquipmentStripePaid: jest.fn(),
  isEquipmentStripeSession: jest.requireActual("./apply-stripe-paid")
    .isEquipmentStripeSession,
}));

jest.mock("./store-orders", () => ({
  getEquipmentOrder: jest.fn(),
}));

jest.mock("./settle-documents", () => ({
  settleEquipmentOrderDocuments: jest.fn(),
}));

jest.mock("@/lib/auth/audit-logger", () => ({
  AUDIT_ACTIONS: { EQUIPMENT_PAYMENT_RECORDED: "equipment.payment.recorded" },
  logAuditAction: jest.fn(),
}));

const unpaidOrder: EquipmentOrder = {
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
  totalCents: 3950,
  status: "submitted",
  paymentStatus: "unpaid",
  paymentMode: "pay_now",
  paymentMethod: null,
  invoiceNumber: null,
  invoiceIssuedAt: null,
  invoiceSnapshot: null,
  receiptNumber: null,
  receiptIssuedAt: null,
  paidAt: null,
  creditNoteNumber: null,
  creditNoteIssuedAt: null,
  stripeCheckoutSessionId: "cs_test_paid",
  pickupSiteId: "gym-a",
  pickupSiteLabel: "Gymnase A",
  notes: "",
  createdAt: "2026-12-23T10:00:00.000Z",
  updatedAt: "2026-12-23T10:00:00.000Z",
};

describe("reconcileEquipmentOrderStripePayment", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("leaves a paid order untouched", async () => {
    const paid = { ...unpaidOrder, paymentStatus: "paid" as const };
    await expect(
      reconcileEquipmentOrderStripePayment({
        db: {} as never,
        order: paid,
        appBaseUrl: "http://localhost:3000",
        actorUid: "u1",
      })
    ).resolves.toBe(paid);
    expect(retrieveCheckoutSession).not.toHaveBeenCalled();
  });

  it("marks the order paid only after Stripe confirms the stored session", async () => {
    (retrieveCheckoutSession as jest.Mock).mockResolvedValue({
      id: "cs_test_paid",
      url: null,
      status: "complete",
      payment_status: "paid",
      amount_total: 3950,
      client_reference_id: "ord_1",
      invoice: null,
      metadata: { kind: "equipment", orderId: "ord_1" },
    });
    (applyEquipmentStripePaid as jest.Mock).mockResolvedValue({
      ok: true,
      duplicate: false,
      orderId: "ord_1",
      amountCents: 3950,
    });
    const paidOrder = { ...unpaidOrder, paymentStatus: "paid" as const };
    (getEquipmentOrder as jest.Mock).mockResolvedValue(paidOrder);
    (settleEquipmentOrderDocuments as jest.Mock).mockResolvedValue(paidOrder);

    await expect(
      reconcileEquipmentOrderStripePayment({
        db: {} as never,
        order: unpaidOrder,
        appBaseUrl: "http://localhost:3000",
        actorUid: "u1",
      })
    ).resolves.toEqual(paidOrder);
    expect(applyEquipmentStripePaid).toHaveBeenCalled();
  });

  it("ignores a paid session that belongs to another order", async () => {
    (retrieveCheckoutSession as jest.Mock).mockResolvedValue({
      id: "cs_test_paid",
      url: null,
      status: "complete",
      payment_status: "paid",
      amount_total: 3950,
      client_reference_id: "other",
      invoice: null,
      metadata: { kind: "equipment", orderId: "other" },
    });

    await expect(
      reconcileEquipmentOrderStripePayment({
        db: {} as never,
        order: unpaidOrder,
        appBaseUrl: "http://localhost:3000",
        actorUid: "u1",
      })
    ).resolves.toBe(unpaidOrder);
    expect(applyEquipmentStripePaid).not.toHaveBeenCalled();
  });
});
