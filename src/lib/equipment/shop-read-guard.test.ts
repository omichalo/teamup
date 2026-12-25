/**
 * @jest-environment node
 */
import { resetRateLimit } from "@/lib/auth/rate-limit";
import { shopReadRateLimitResponse } from "./shop-read-guard";

function requestForIp(ip: string): Request {
  return new Request("http://localhost:3000/api/shop/equipment/products", {
    headers: { "x-forwarded-for": ip },
  });
}

describe("shopReadRateLimitResponse", () => {
  it("laisse passer les lectures catalogue sous le plafond", () => {
    const ip = "203.0.113.10";
    resetRateLimit(`shop-equipment-catalog:${ip}`);
    expect(shopReadRateLimitResponse(requestForIp(ip), "catalog")).toBeNull();
  });

  it("bloque le catalogue au-delà de 90 lectures", () => {
    const ip = "203.0.113.11";
    resetRateLimit(`shop-equipment-catalog:${ip}`);
    for (let index = 0; index < 90; index += 1) {
      expect(shopReadRateLimitResponse(requestForIp(ip), "catalog")).toBeNull();
    }
    const blocked = shopReadRateLimitResponse(requestForIp(ip), "catalog");
    expect(blocked?.status).toBe(429);
  });

  it("compte les images dans un seau distinct", () => {
    const ip = "203.0.113.12";
    resetRateLimit(`shop-equipment-catalog:${ip}`);
    resetRateLimit(`shop-equipment-image:${ip}`);
    for (let index = 0; index < 90; index += 1) {
      shopReadRateLimitResponse(requestForIp(ip), "catalog");
    }
    expect(shopReadRateLimitResponse(requestForIp(ip), "image")).toBeNull();
  });
});
