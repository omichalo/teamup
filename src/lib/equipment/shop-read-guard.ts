import { checkRateLimit } from "@/lib/auth/rate-limit";
import { getClientIp } from "@/lib/auth/request-ip";
import { jsonNoStore } from "@/lib/http/cache-headers";

const WINDOW_MS = 15 * 60 * 1000;

export function shopReadRateLimitResponse(
  req: Request,
  bucket: "catalog" | "image" | "mode"
): ReturnType<typeof jsonNoStore> | null {
  const max = bucket === "image" ? 400 : bucket === "mode" ? 180 : 90;
  const rate = checkRateLimit(
    `shop-equipment-${bucket}:${getClientIp(req)}`,
    max,
    WINDOW_MS
  );
  if (rate.allowed) return null;
  return jsonNoStore({ error: "Trop de requêtes" }, { status: 429 });
}
