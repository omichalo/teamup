import { jsonNoStore } from "@/lib/http/cache-headers";
import { getEquipmentReleaseMode } from "@/lib/equipment/release-mode-server";

import { shopReadRateLimitResponse } from "@/lib/equipment/shop-read-guard";

export const runtime = "nodejs";

export async function GET(req: Request) {
  const limited = shopReadRateLimitResponse(req, "mode");
  if (limited) return limited;
  return jsonNoStore({ mode: await getEquipmentReleaseMode() });
}
