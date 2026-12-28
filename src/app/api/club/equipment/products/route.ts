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
import { equipmentErrorMessage } from "@/lib/equipment/errors";
import { readJsonBody } from "@/lib/equipment/http";
import { resolveProductPartnerWrite } from "@/lib/equipment/partners";
import { tracksStockDefaultForCategory } from "@/lib/equipment/categories";
import { requireActiveEquipmentCategory } from "@/lib/equipment/require-category";
import { equipmentProductWriteSchema } from "@/lib/equipment/schema";
import {
  listEquipmentProducts,
  toPublicProducts,
  upsertEquipmentProduct,
} from "@/lib/equipment/store-products";
import {
  defaultVariantsForProfile,
  slugifyEquipmentId,
} from "@/lib/equipment/variants";

export async function GET(req: Request) {
  const auth = await requireEquipmentShop("catalog");
  if (!auth.ok) return auth.response;
  const staffView =
    new URL(req.url).searchParams.get("scope") === "manage" &&
    isEquipmentStaff(auth.session.role);
  try {
    const products = await listEquipmentProducts(auth.session.db, {
      includeInactive: staffView,
    });
    return jsonNoStore({
      products: await toPublicProducts(auth.session.db, products),
    });
  } catch (error) {
    console.error("[equipment] list products", error);
    return jsonNoStore({ error: "Catalogue indisponible" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  if (!validateOrigin(req)) return invalidOriginResponse();
  const auth = await requireEquipmentStaff("catalog");
  if (!auth.ok) return auth.response;
  const json = await readJsonBody(req);
  if (!json.ok) return json.response;
  const parsed = equipmentProductWriteSchema.safeParse(json.body);
  if (!parsed.success) {
    return jsonNoStore({ error: "Article invalide" }, { status: 400 });
  }
  try {
    const id = parsed.data.id ?? slugifyEquipmentId(parsed.data.name);
    const category = await requireActiveEquipmentCategory(
      auth.session.db,
      parsed.data.category
    );
    const partner = resolveProductPartnerWrite(parsed.data);
    const product = await upsertEquipmentProduct(auth.session.db, {
      id,
      name: parsed.data.name,
      category: category.id,
      description: parsed.data.description,
      priceCents: parsed.data.priceCents,
      publicPriceCents:
        parsed.data.publicPriceCents !== undefined
          ? parsed.data.publicPriceCents
          : (partner?.publicPriceCents ?? null),
      variants:
        parsed.data.variants ?? defaultVariantsForProfile(category.variantProfile),
      imagePath: null,
      imagePaths: [],
      partner,
      tracksStock:
        parsed.data.tracksStock ??
        tracksStockDefaultForCategory(category.id, [category]),
      active: parsed.data.active && parsed.data.priceCents != null,
      featured: parsed.data.featured,
    });
    logAuditAction(AUDIT_ACTIONS.EQUIPMENT_PRODUCT_UPSERTED, auth.session.uid, {
      resource: "equipmentProduct",
      resourceId: product.id,
      details: { priceCents: product.priceCents, active: product.active },
      success: true,
    });
    return jsonNoStore({ product }, { status: 201 });
  } catch (error) {
    return jsonNoStore(
      { error: equipmentErrorMessage(error, "Enregistrement impossible") },
      { status: 400 }
    );
  }
}
