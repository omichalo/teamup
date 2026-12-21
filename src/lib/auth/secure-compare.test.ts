import { secureCompare, secureCompareBearer } from "@/lib/auth/secure-compare";

describe("secureCompare", () => {
  it("accepte deux chaînes identiques", () => {
    expect(secureCompare("secret-value", "secret-value")).toBe(true);
  });

  it("refuse une chaîne différente de même longueur", () => {
    expect(secureCompare("secret-value", "secret-valuX")).toBe(false);
  });

  it("refuse une longueur différente", () => {
    expect(secureCompare("short", "much-longer-secret")).toBe(false);
  });
});

describe("secureCompareBearer", () => {
  it("accepte le bearer exact", () => {
    expect(secureCompareBearer("Bearer club-secret", "club-secret")).toBe(true);
  });

  it("refuse un préfixe manquant ou un secret proche", () => {
    expect(secureCompareBearer("club-secret", "club-secret")).toBe(false);
    expect(secureCompareBearer("Bearer club-secreX", "club-secret")).toBe(false);
  });
});
