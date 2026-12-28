export const runtime = "nodejs";

import { validateOrigin } from "@/lib/auth/csrf-utils";
import { AUDIT_ACTIONS, logAuditAction } from "@/lib/auth/audit-logger";
import { jsonNoStore } from "@/lib/http/cache-headers";
import {
  invalidOriginResponse,
  requireEquipmentStaff,
} from "@/lib/equipment/api-auth";
import { equipmentErrorMessage } from "@/lib/equipment/errors";
import { readJsonBody } from "@/lib/equipment/http";
import { equipmentCategoryWriteSchema } from "@/lib/equipment/schema";
import {
  getEquipmentCategory,
  upsertEquipmentCategory,
} from "@/lib/equipment/store-categories";

type RouteContext = { params: Promise<{ id: string }> };

export async function PATCH(req: Request, context: RouteContext) {
  if (!validateOrigin(req)) return invalidOriginResponse();
  const auth = await requireEquipmentStaff("catalog");
  if (!auth.ok) return auth.response;
  const { id } = await context.params;
  const existing = await getEquipmentCategory(auth.session.db, id);
  if (!existing) {
    return jsonNoStore({ error: "Rayon introuvable" }, { status: 404 });
  }
  const json = await readJsonBody(req);
  if (!json.ok) return json.response;
  const parsed = equipmentCategoryWriteSchema.safeParse({
    ...existing,
    ...(json.body as object),
    id,
  });
  if (!parsed.success) {
    return jsonNoStore({ error: "Rayon invalide" }, { status: 400 });
  }
  try {
    const category = await upsertEquipmentCategory(auth.session.db, {
      ...parsed.data,
      id,
    });
    logAuditAction(AUDIT_ACTIONS.EQUIPMENT_CATEGORY_UPSERTED, auth.session.uid, {
      resource: "equipmentCategory",
      resourceId: category.id,
      details: { label: category.label, archived: category.archived },
      success: true,
    });
    return jsonNoStore({ category });
  } catch (error) {
    return jsonNoStore(
      { error: equipmentErrorMessage(error, "Rayon impossible") },
      { status: 400 }
    );
  }
}
