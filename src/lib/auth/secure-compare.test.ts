import { secureEqualString } from "@/lib/auth/secure-compare";

describe("secureEqualString", () => {
  it("accepte une égalité exacte et refuse une différence", () => {
    expect(secureEqualString("Bearer secret", "Bearer secret")).toBe(true);
    expect(secureEqualString("Bearer secret", "Bearer secret2")).toBe(false);
    expect(secureEqualString("a", "ab")).toBe(false);
  });
});
