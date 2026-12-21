import { validateInternalRedirect } from "@/lib/auth/redirect-utils";

describe("validateInternalRedirect", () => {
  it("conserve un chemin interne et sa query", () => {
    expect(validateInternalRedirect("/compositions?journee=2")).toBe(
      "/compositions?journee=2"
    );
  });

  it("rejette les redirections hors application", () => {
    expect(validateInternalRedirect("https://evil.example/phish")).toBe("/");
    expect(validateInternalRedirect("//evil.example")).toBe("/");
    expect(validateInternalRedirect("/\\evil.example")).toBe("/");
    expect(validateInternalRedirect("javascript:alert(1)")).toBe("/");
    expect(validateInternalRedirect("/../admin")).toBe("/");
    expect(validateInternalRedirect(null)).toBe("/");
  });
});
