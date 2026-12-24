import { isEquipmentStripeSession } from "./apply-stripe-paid";

describe("equipment stripe webhook mapping", () => {
  it("detects equipment checkout sessions", () => {
    expect(
      isEquipmentStripeSession({ kind: "equipment", orderId: "ord_1" })
    ).toBe(true);
    expect(isEquipmentStripeSession({ registrationId: "reg_1" })).toBe(false);
    expect(isEquipmentStripeSession(undefined)).toBe(false);
  });
});
