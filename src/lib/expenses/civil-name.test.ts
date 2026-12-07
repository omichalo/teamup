import { isUsableCivilName, normalizeCivilName } from "./civil-name";

describe("civil name", () => {
  it("accepts first + last name", () => {
    expect(isUsableCivilName("Alice Martin")).toBe(true);
  });

  it("rejects emails and local parts", () => {
    expect(isUsableCivilName("alice@example.com")).toBe(false);
    expect(isUsableCivilName("alice.martin")).toBe(false);
    expect(isUsableCivilName("")).toBe(false);
  });

  it("normalizes whitespace", () => {
    expect(normalizeCivilName("  Alice   Martin ")).toBe("Alice Martin");
  });
});
