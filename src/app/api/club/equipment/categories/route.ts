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
import { equipmentCategoryWriteSchema } from "@/lib/equipment/schema";
import {
  listEquipmentCategories,
  upsertEquipmentCategory,
} from "@/lib/equipment/store-categories";

export async function GET(req: Request) {
  const auth = await requireEquipmentShop("catalog");
  if (!auth.ok) return auth.response;
  const staffView =
    new URL(req.url).searchParams.get("scope") === "manage" &&
    isEquipmentStaff(auth.session.role);
  try {
    const categories = await listEquipmentCategories(auth.session.db, {
      includeArchived: staffView,
    });
    return jsonNoStore({ categories });
  } catch (error) {
    console.error("[equipment] list categories", error);
    return jsonNoStore({ error: "Rayons indisponibles" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  if (!validateOrigin(req)) return invalidOriginResponse();
  const auth = await requireEquipmentStaff("catalog");
  if (!auth.ok) return auth.response;
  const json = await readJsonBody(req);
  if (!json.ok) return json.response;
  const parsed = equipmentCategoryWriteSchema.safeParse(json.body);
  if (!parsed.success) {
    return jsonNoStore({ error: "Rayon invalide" }, { status: 400 });
  }
  try {
    const category = await upsertEquipmentCategory(auth.session.db, parsed.data);
    logAuditAction(AUDIT_ACTIONS.EQUIPMENT_CATEGORY_UPSERTED, auth.session.uid, {
      resource: "equipmentCategory",
      resourceId: category.id,
      details: { label: category.label, archived: category.archived },
      success: true,
    });
    return jsonNoStore({ category }, { status: 201 });
  } catch (error) {
    return jsonNoStore(
      { error: equipmentErrorMessage(error, "Rayon impossible") },
      { status: 400 }
    );
  }
}
