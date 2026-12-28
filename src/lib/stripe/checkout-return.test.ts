import { isStripeCheckoutReturn } from "./checkout-return";

describe("isStripeCheckoutReturn", () => {
  it("reconnaît le retour adhésion et le retour commande boutique", () => {
    expect(isStripeCheckoutReturn("/club/mes-inscriptions", "success")).toBe(
      true
    );
    expect(isStripeCheckoutReturn("/club/mes-inscriptions", "cancelled")).toBe(
      true
    );
    expect(
      isStripeCheckoutReturn("/club/materiel/commandes/ord_1", "success")
    ).toBe(true);
  });

  it("ignore les autres pages et les query incomplètes", () => {
    expect(isStripeCheckoutReturn("/club/mes-inscriptions", null)).toBe(false);
    expect(isStripeCheckoutReturn("/club/mes-inscriptions", "pending")).toBe(
      false
    );
    expect(isStripeCheckoutReturn("/club/materiel/commandes", "success")).toBe(
      false
    );
    expect(
      isStripeCheckoutReturn("/club/materiel/commandes/ord_1/extra", "success")
    ).toBe(false);
    expect(isStripeCheckoutReturn("/dashboard", "success")).toBe(false);
  });
});
