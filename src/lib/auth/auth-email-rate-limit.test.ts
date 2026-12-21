import {
  authEmailRateLimitKey,
  checkAuthEmailAndIpRateLimit,
  checkAuthEmailRateLimit,
  AUTH_EMAIL_IP_RATE_LIMIT_MAX,
  AUTH_EMAIL_RATE_LIMIT_MAX,
} from "./auth-email-rate-limit";
import { resetRateLimit } from "./rate-limit";

describe("auth-email-rate-limit", () => {
  const email = "User@Example.com";

  beforeEach(() => {
    resetRateLimit(authEmailRateLimitKey("password-reset", email));
    resetRateLimit(authEmailRateLimitKey("verification", email));
    resetRateLimit("auth:password-reset:ip:203.0.113.10");
  });

  it("uses separate keys per scope", () => {
    expect(authEmailRateLimitKey("password-reset", email)).toBe(
      "auth:password-reset:user@example.com"
    );
    expect(authEmailRateLimitKey("verification", email)).toBe(
      "auth:verification:user@example.com"
    );
  });

  it("does not share quota between password-reset and verification", () => {
    for (let i = 0; i < AUTH_EMAIL_RATE_LIMIT_MAX; i++) {
      const result = checkAuthEmailRateLimit("password-reset", email);
      expect(result.allowed).toBe(true);
    }
    expect(checkAuthEmailRateLimit("password-reset", email).allowed).toBe(false);
    expect(checkAuthEmailRateLimit("verification", email).allowed).toBe(true);
  });

  it("bloque d'abord le quota IP sans consommer d'autres e-mails", () => {
    const ip = "203.0.113.10";
    resetRateLimit(`auth:password-reset:ip:${ip}`);
    for (let i = 0; i < AUTH_EMAIL_IP_RATE_LIMIT_MAX; i++) {
      const result = checkAuthEmailAndIpRateLimit(
        "password-reset",
        `user${i}@example.com`,
        ip
      );
      expect(result.allowed).toBe(true);
    }
    expect(
      checkAuthEmailAndIpRateLimit("password-reset", "blocked@example.com", ip)
        .allowed
    ).toBe(false);
    expect(
      checkAuthEmailRateLimit("password-reset", "blocked@example.com").allowed
    ).toBe(true);
  });
});
