export const runtime = "nodejs";

import { validateOrigin } from "@/lib/auth/csrf-utils";
import { AUDIT_ACTIONS, logAuditAction } from "@/lib/auth/audit-logger";
import { jsonNoStore } from "@/lib/http/cache-headers";
import {
  invalidOriginResponse,
  requireEquipmentStaff,
} from "@/lib/equipment/api-auth";
import { seedEquipmentCatalog } from "@/lib/equipment/seed-catalog";

export async function POST(req: Request) {
  if (!validateOrigin(req)) return invalidOriginResponse();
  const auth = await requireEquipmentStaff();
  if (!auth.ok) return auth.response;
  try {
    const result = await seedEquipmentCatalog(auth.session.db, auth.session.uid);
    logAuditAction(AUDIT_ACTIONS.EQUIPMENT_CATALOG_SEEDED, auth.session.uid, {
      resource: "equipmentProduct",
      details: result,
      success: true,
    });
    return jsonNoStore(result);
  } catch (error) {
    console.error("[equipment] seed", error);
    return jsonNoStore({ error: "Import du catalogue impossible" }, { status: 500 });
  }
}
