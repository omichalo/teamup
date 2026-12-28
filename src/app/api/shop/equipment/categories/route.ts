export const runtime = "nodejs";

import { publicEquipmentCatalogResponse } from "@/lib/equipment/api-auth";
import { jsonNoStore } from "@/lib/http/cache-headers";
import { getFirestoreAdmin } from "@/lib/firebase-admin";
import { shopReadRateLimitResponse } from "@/lib/equipment/shop-read-guard";
import { listEquipmentCategories } from "@/lib/equipment/store-categories";

export async function GET(req: Request) {
  const limited = shopReadRateLimitResponse(req, "catalog");
  if (limited) return limited;
  const unavailable = await publicEquipmentCatalogResponse();
  if (unavailable) return unavailable;
  try {
    const categories = await listEquipmentCategories(getFirestoreAdmin());
    return jsonNoStore({ categories });
  } catch (error) {
    console.error("[shop] list categories", error);
    return jsonNoStore({ error: "Rayons indisponibles" }, { status: 500 });
  }
}
