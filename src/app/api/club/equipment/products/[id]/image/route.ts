export const runtime = "nodejs";

import { NextResponse } from "next/server";
import { validateOrigin } from "@/lib/auth/csrf-utils";
import { checkRateLimit } from "@/lib/auth/rate-limit";
import { jsonNoStore } from "@/lib/http/cache-headers";
import {
  invalidOriginResponse,
  requireEquipmentShop,
  requireEquipmentStaff,
} from "@/lib/equipment/api-auth";
import {
  readEquipmentProductImage,
  uploadEquipmentProductImage,
} from "@/lib/equipment/product-image";
import {
  getEquipmentProduct,
  upsertEquipmentProduct,
} from "@/lib/equipment/store-products";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(req: Request, context: RouteContext) {
  const auth = await requireEquipmentShop("catalog");
  if (!auth.ok) return auth.response;
  const { id } = await context.params;
  const product = await getEquipmentProduct(auth.session.db, id);
  const paths =
    product && product.imagePaths.length > 0
      ? product.imagePaths
      : product?.imagePath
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
        "Cache-Control": "private, max-age=300",
      },
    });
  } catch (error) {
    console.error("[equipment] read image", error);
    return jsonNoStore({ error: "Photo indisponible" }, { status: 500 });
  }
}

export async function POST(req: Request, context: RouteContext) {
  if (!validateOrigin(req)) return invalidOriginResponse();
  const auth = await requireEquipmentStaff("catalog");
  if (!auth.ok) return auth.response;
  const rate = checkRateLimit(`equipment-image:${auth.session.uid}`, 30, 60 * 60 * 1000);
  if (!rate.allowed) {
    return jsonNoStore({ error: "Trop de téléversements" }, { status: 429 });
  }
  const { id } = await context.params;
  const product = await getEquipmentProduct(auth.session.db, id);
  if (!product) {
    return jsonNoStore({ error: "Article introuvable" }, { status: 404 });
  }
  const form = await req.formData();
  const file = form.get("file");
  if (!(file instanceof File)) {
    return jsonNoStore({ error: "Fichier manquant" }, { status: 400 });
  }
  try {
    const uploaded = await uploadEquipmentProductImage({
      productId: id,
      uid: auth.session.uid,
      buffer: Buffer.from(await file.arrayBuffer()),
    });
    const extras = product.imagePaths.filter(
      (path) => path !== product.imagePath
    );
    const saved = await upsertEquipmentProduct(auth.session.db, {
      ...product,
      imagePath: uploaded.storagePath,
      imagePaths: [uploaded.storagePath, ...extras],
    });
    return jsonNoStore({ product: saved });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Upload impossible";
    return jsonNoStore({ error: message }, { status: 400 });
  }
}
