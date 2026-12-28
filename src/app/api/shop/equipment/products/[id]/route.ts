export const runtime = "nodejs";

import { publicEquipmentCatalogResponse } from "@/lib/equipment/api-auth";
import { jsonNoStore } from "@/lib/http/cache-headers";
import { getFirestoreAdmin } from "@/lib/firebase-admin";
import { shopReadRateLimitResponse } from "@/lib/equipment/shop-read-guard";
import {
  isShopVisibleProduct,
  toShopProducts,
} from "@/lib/equipment/shop-catalog";
import { getEquipmentProduct } from "@/lib/equipment/store-products";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(req: Request, context: RouteContext) {
  const limited = shopReadRateLimitResponse(req, "catalog");
  if (limited) return limited;
  const unavailable = await publicEquipmentCatalogResponse();
  if (unavailable) return unavailable;
  const { id } = await context.params;
  try {
    const db = getFirestoreAdmin();
    const product = await getEquipmentProduct(db, id);
    if (!product || !isShopVisibleProduct(product)) {
      return jsonNoStore({ error: "Article introuvable" }, { status: 404 });
    }
    const [shopProduct] = await toShopProducts(db, [product]);
    return jsonNoStore({ product: shopProduct });
  } catch (error) {
    console.error("[shop] get product", error);
    return jsonNoStore({ error: "Article indisponible" }, { status: 500 });
  }
}
