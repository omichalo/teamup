import { generateCSRFToken, validateOrigin } from "@/lib/auth/csrf-utils";

function fakeRequest(headers: Record<string, string>): Request {
  return {
    headers: {
      get: (name: string) => headers[name.toLowerCase()] ?? null,
    },
  } as Request;
}

describe("generateCSRFToken", () => {
  const originalSecret = process.env.CSRF_SECRET;

  beforeEach(() => {
    process.env.CSRF_SECRET = "unit-test-csrf-secret";
  });

  afterEach(() => {
    process.env.CSRF_SECRET = originalSecret;
  });

  it("n'inclut pas le secret dans le jeton", async () => {
    const token = await generateCSRFToken("user-1");
    expect(token).not.toContain("unit-test-csrf-secret");
    expect(token.split(".")).toHaveLength(3);
    expect(token.startsWith("user-1.")).toBe(true);
  });
});

describe("validateOrigin", () => {
  const originalNodeEnv = process.env.NODE_ENV;
  const originalAppUrl = process.env.APP_URL;
  const originalPublicAppUrl = process.env.NEXT_PUBLIC_APP_URL;

  afterEach(() => {
    process.env.NODE_ENV = originalNodeEnv;
    process.env.APP_URL = originalAppUrl;
    process.env.NEXT_PUBLIC_APP_URL = originalPublicAppUrl;
  });

  it("refuse en production un hôte qui contient localhost sans être l'app", () => {
    process.env.NODE_ENV = "production";
    process.env.APP_URL = "https://teamup.sqyping.fr";
    const req = fakeRequest({ origin: "https://notlocalhost.evil.example" });
    expect(validateOrigin(req)).toBe(false);
  });

  it("accepte localhost en développement", () => {
    process.env.NODE_ENV = "development";
    const req = fakeRequest({ origin: "http://localhost:3000" });
    expect(validateOrigin(req)).toBe(true);
  });

  it("refuse en production une mutation sans Origin ni Referer", () => {
    process.env.NODE_ENV = "production";
    process.env.APP_URL = "https://teamup.sqyping.fr";
    const req = fakeRequest({ host: "teamup.sqyping.fr" });
    expect(validateOrigin(req)).toBe(false);
  });

  it("accepte en production une Origin alignée sur APP_URL", () => {
    process.env.NODE_ENV = "production";
    process.env.APP_URL = "https://teamup.sqyping.fr";
    const req = fakeRequest({ origin: "https://teamup.sqyping.fr" });
    expect(validateOrigin(req)).toBe(true);
  });
});
