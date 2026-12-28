import { closeEquipmentCheckout } from "./close-checkout";
import { expireCheckoutSession, retrieveCheckoutSession } from "@/lib/stripe/checkout-session";
import { confirmEquipmentCheckoutPaid } from "./confirm-stripe-checkout";
import { serializeOrder } from "./serialize";

jest.mock("@/lib/stripe/checkout-session", () => ({
  ...jest.requireActual("@/lib/stripe/checkout-session"),
  retrieveCheckoutSession: jest.fn(), expireCheckoutSession: jest.fn(),
}));
jest.mock("./confirm-stripe-checkout", () => ({ confirmEquipmentCheckoutPaid: jest.fn() }));

const order = serializeOrder("order", { stripeCheckoutSessionId: "cs_test_one", status: "submitted", paymentStatus: "unpaid" });
const session = { id: "cs_test_one", status: "open", payment_status: "unpaid", metadata: { kind: "equipment", orderId: order.id } };
const params = { db: {} as never, order, appBaseUrl: "https://example.test", actorUid: "member" };

describe("closing equipment Checkout before cancellation", () => {
  beforeEach(() => jest.clearAllMocks());
  it("expires an open session before allowing stock release", async () => {
    (retrieveCheckoutSession as jest.Mock).mockResolvedValue(session);
    (expireCheckoutSession as jest.Mock).mockResolvedValue({ ...session, status: "expired" });
    await expect(closeEquipmentCheckout(params)).resolves.toBe(order);
    expect(expireCheckoutSession).toHaveBeenCalledWith(session.id);
  });
  it("reconciles payment that wins the race to expiration", async () => {
    (retrieveCheckoutSession as jest.Mock).mockResolvedValue(session);
    (expireCheckoutSession as jest.Mock).mockResolvedValue({ ...session, status: "complete", payment_status: "paid" });
    const paid = { ...order, paymentStatus: "paid" };
    (confirmEquipmentCheckoutPaid as jest.Mock).mockResolvedValue({ ok: true, order: paid });
    await expect(closeEquipmentCheckout(params)).resolves.toBe(paid);
    expect(confirmEquipmentCheckoutPaid).toHaveBeenCalled();
  });
  it("blocks while a completed session still has an unsettled payment", async () => {
    (retrieveCheckoutSession as jest.Mock).mockResolvedValue({ ...session, status: "complete" });
    await expect(closeEquipmentCheckout(params)).rejects.toThrow("encore en cours");
    expect(expireCheckoutSession).not.toHaveBeenCalled();
  });
  it("does not expire a checkout belonging to another order", async () => {
    (retrieveCheckoutSession as jest.Mock).mockResolvedValue({ ...session, metadata: { ...session.metadata, orderId: "other" } });
    await expect(closeEquipmentCheckout(params)).rejects.toThrow("incohérente");
    expect(expireCheckoutSession).not.toHaveBeenCalled();
  });
});
