export const runtime = "nodejs";

import { publicEquipmentCatalogResponse } from "@/lib/equipment/api-auth";
import { jsonNoStore } from "@/lib/http/cache-headers";
import { getFirestoreAdmin } from "@/lib/firebase-admin";
import { shopReadRateLimitResponse } from "@/lib/equipment/shop-read-guard";
import { toShopProducts } from "@/lib/equipment/shop-catalog";
import { listEquipmentProducts } from "@/lib/equipment/store-products";

export async function GET(req: Request) {
  const limited = shopReadRateLimitResponse(req, "catalog");
  if (limited) return limited;
  const unavailable = await publicEquipmentCatalogResponse();
  if (unavailable) return unavailable;
  try {
    const db = getFirestoreAdmin();
    const products = await listEquipmentProducts(db);
    return jsonNoStore({ products: await toShopProducts(db, products) });
  } catch (error) {
    console.error("[shop] list products", error);
    return jsonNoStore({ error: "Catalogue indisponible" }, { status: 500 });
  }
}
