import { getClientIp } from "@/lib/auth/request-ip";

function requestWith(headers: Record<string, string>): Request {
  const normalized = new Map(
    Object.entries(headers).map(([key, value]) => [key.toLowerCase(), value])
  );
  return {
    headers: {
      get(name: string) {
        return normalized.get(name.toLowerCase()) ?? null;
      },
    },
  } as Request;
}

describe("getClientIp", () => {
  it("utilise le dernier relais X-Forwarded-For, pas la valeur forgée en tête", () => {
    const req = requestWith({
      "x-forwarded-for": "203.0.113.8, 198.51.100.20",
    });
    expect(getClientIp(req)).toBe("198.51.100.20");
  });

  it("retombe sur x-real-ip puis unknown", () => {
    expect(getClientIp(requestWith({ "x-real-ip": "192.0.2.10" }))).toBe("192.0.2.10");
    expect(getClientIp(requestWith({}))).toBe("unknown");
  });

  it("ignore un relais trop long", () => {
    const huge = "a".repeat(200);
    expect(getClientIp(requestWith({ "x-forwarded-for": `1.1.1.1, ${huge}` }))).toBe(
      "1.1.1.1"
    );
  });
});
