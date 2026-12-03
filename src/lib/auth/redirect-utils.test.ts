import { validateInternalRedirect } from "@/lib/auth/redirect-utils";

describe("validateInternalRedirect", () => {
  it("conserve un chemin interne", () => {
    expect(validateInternalRedirect("/club/inscription?step=2")).toBe(
      "/club/inscription?step=2"
    );
  });

  it("rejette les redirections hors site", () => {
    expect(validateInternalRedirect("https://evil.example")).toBe("/");
    expect(validateInternalRedirect("//evil.example")).toBe("/");
    expect(validateInternalRedirect("/\\evil.example")).toBe("/");
    expect(validateInternalRedirect("/%2f%2fevil.example")).toBe("/");
    expect(validateInternalRedirect("/%2e%2e/secret")).toBe("/");
    expect(validateInternalRedirect("/login\nSet-Cookie")).toBe("/");
  });
});
