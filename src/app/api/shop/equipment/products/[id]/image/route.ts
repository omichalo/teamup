export const runtime = "nodejs";

import { NextResponse } from "next/server";
import { publicEquipmentCatalogResponse } from "@/lib/equipment/api-auth";
import { jsonNoStore } from "@/lib/http/cache-headers";
import { getFirestoreAdmin } from "@/lib/firebase-admin";
import { readEquipmentProductImage } from "@/lib/equipment/product-image";
import { shopReadRateLimitResponse } from "@/lib/equipment/shop-read-guard";
import { isShopVisibleProduct } from "@/lib/equipment/shop-catalog";
import { getEquipmentProduct } from "@/lib/equipment/store-products";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(req: Request, context: RouteContext) {
  const limited = shopReadRateLimitResponse(req, "image");
  if (limited) return limited;
  const unavailable = await publicEquipmentCatalogResponse();
  if (unavailable) return unavailable;
  const { id } = await context.params;
  const product = await getEquipmentProduct(getFirestoreAdmin(), id);
  if (!product || !isShopVisibleProduct(product)) {
    return jsonNoStore({ error: "Photo introuvable" }, { status: 404 });
  }
  const paths =
    product.imagePaths.length > 0
      ? product.imagePaths
      : product.imagePath
        ? [product.imagePath]
        : [];
  const index = Number(new URL(req.url).searchParams.get("n") ?? "0");
  const storagePath =
    Number.isInteger(index) && index >= 0 ? paths[index] : undefined;
  if (!storagePath) {
    return jsonNoStore({ error: "Photo introuvable" }, { status: 404 });
  }
  try {
    const image = await readEquipmentProductImage(storagePath, id);
    return new NextResponse(new Uint8Array(image.buffer), {
      headers: {
        "Content-Type": image.contentType,
        "Cache-Control": "private, no-store",
      },
    });
  } catch (error) {
    console.error("[shop] read image", error);
    return jsonNoStore({ error: "Photo indisponible" }, { status: 500 });
  }
}
