export const runtime = "nodejs";

import { validateOrigin } from "@/lib/auth/csrf-utils";
import { AUDIT_ACTIONS, logAuditAction } from "@/lib/auth/audit-logger";
import { jsonNoStore } from "@/lib/http/cache-headers";
import { isEquipmentStaff } from "@/lib/equipment/access";
import {
  invalidOriginResponse,
  requireEquipmentShop,
  requireEquipmentStaff,
} from "@/lib/equipment/api-auth";
import { readJsonBody } from "@/lib/equipment/http";
import { equipmentErrorMessage } from "@/lib/equipment/errors";
import { resolveProductPartnerWrite } from "@/lib/equipment/partners";
import { requireActiveEquipmentCategory } from "@/lib/equipment/require-category";
import { deleteEquipmentProduct } from "@/lib/equipment/product-delete";
import { equipmentVariantRemovalBlock } from "@/lib/equipment/product-guards";
import { equipmentProductWriteSchema } from "@/lib/equipment/schema";
import {
  getEquipmentProduct,
  toPublicProducts,
  upsertEquipmentProduct,
} from "@/lib/equipment/store-products";
import { listStockRecords } from "@/lib/equipment/store-stock";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_req: Request, context: RouteContext) {
  const auth = await requireEquipmentShop("catalog");
  if (!auth.ok) return auth.response;
  const { id } = await context.params;
  const product = await getEquipmentProduct(auth.session.db, id);
  if (!product) {
    return jsonNoStore({ error: "Article introuvable" }, { status: 404 });
  }
  if (
    (!product.active || product.priceCents == null) &&
    !isEquipmentStaff(auth.session.role)
  ) {
    return jsonNoStore({ error: "Article introuvable" }, { status: 404 });
  }
  const [publicProduct] = await toPublicProducts(auth.session.db, [product]);
  return jsonNoStore({ product: publicProduct });
}

export async function PATCH(req: Request, context: RouteContext) {
  if (!validateOrigin(req)) return invalidOriginResponse();
  const auth = await requireEquipmentStaff("catalog");
  if (!auth.ok) return auth.response;
  const { id } = await context.params;
  const existing = await getEquipmentProduct(auth.session.db, id);
  if (!existing) {
    return jsonNoStore({ error: "Article introuvable" }, { status: 404 });
  }
  const json = await readJsonBody(req);
  if (!json.ok) return json.response;
  const parsed = equipmentProductWriteSchema.safeParse({
    ...existing,
    ...(json.body as object),
    id,
  });
  if (!parsed.success) {
    return jsonNoStore({ error: "Article invalide" }, { status: 400 });
  }
  const nextVariants = parsed.data.variants ?? existing.variants;
  const variantBlock = equipmentVariantRemovalBlock({
    productId: id,
    previous: existing.variants,
    next: nextVariants,
    stock: await listStockRecords(auth.session.db),
  });
  if (variantBlock) {
    return jsonNoStore({ error: variantBlock }, { status: 409 });
  }
  await requireActiveEquipmentCategory(auth.session.db, parsed.data.category);
  const product = await upsertEquipmentProduct(auth.session.db, {
    ...existing,
    name: parsed.data.name,
    category: parsed.data.category,
    description: parsed.data.description,
    priceCents: parsed.data.priceCents,
    publicPriceCents:
      parsed.data.publicPriceCents !== undefined
        ? parsed.data.publicPriceCents
        : existing.publicPriceCents,
    variants: nextVariants,
    partner: resolveProductPartnerWrite(parsed.data, existing.partner),
    tracksStock: parsed.data.tracksStock ?? existing.tracksStock,
    active: parsed.data.active && parsed.data.priceCents != null,
    featured: parsed.data.featured,
  });
  logAuditAction(AUDIT_ACTIONS.EQUIPMENT_PRODUCT_UPSERTED, auth.session.uid, {
    resource: "equipmentProduct",
    resourceId: product.id,
    details: { priceCents: product.priceCents, active: product.active },
    success: true,
  });
  return jsonNoStore({ product });
}

export async function DELETE(req: Request, context: RouteContext) {
  if (!validateOrigin(req)) return invalidOriginResponse();
  const auth = await requireEquipmentStaff();
  if (!auth.ok) return auth.response;
  const { id } = await context.params;
  try {
    await deleteEquipmentProduct(auth.session.db, id);
    logAuditAction(AUDIT_ACTIONS.EQUIPMENT_PRODUCT_DELETED, auth.session.uid, {
      resource: "equipmentProduct",
      resourceId: id,
      success: true,
    });
    return jsonNoStore({ ok: true });
  } catch (error) {
    const message = equipmentErrorMessage(error, "Suppression impossible");
    const status =
      message === "Article introuvable"
        ? 404
        : message === "Suppression impossible"
          ? 500
          : 409;
    if (status === 500) {
      console.error("[equipment] delete product", error);
    }
    return jsonNoStore({ error: message }, { status });
  }
}
