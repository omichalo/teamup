import { canTransitionOrderStatus } from "./order-status";

describe("equipment order status", () => {
  it("allows the staff preparation path", () => {
    expect(canTransitionOrderStatus("submitted", "preparing")).toBe(true);
    expect(canTransitionOrderStatus("preparing", "ready")).toBe(true);
    expect(canTransitionOrderStatus("ready", "delivered")).toBe(true);
    expect(canTransitionOrderStatus("delivered", "cancelled")).toBe(false);
  });
});
