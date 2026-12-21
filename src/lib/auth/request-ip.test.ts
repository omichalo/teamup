import { getClientIp } from "@/lib/auth/request-ip";

function requestWith(headers: Record<string, string>): Request {
  return {
    headers: {
      get(name: string) {
        return headers[name.toLowerCase()] ?? null;
      },
    },
  } as Request;
}

describe("getClientIp", () => {
  it("utilise le dernier relais X-Forwarded-For", () => {
    const req = requestWith({
      "x-forwarded-for": "1.2.3.4, 10.0.0.8",
    });
    expect(getClientIp(req)).toBe("10.0.0.8");
  });

  it("retombe sur x-real-ip puis unknown", () => {
    expect(getClientIp(requestWith({ "x-real-ip": " 192.0.2.9 " }))).toBe(
      "192.0.2.9"
    );
    expect(getClientIp(requestWith({}))).toBe("unknown");
  });
});
