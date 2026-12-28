export const runtime = "nodejs";

import { validateOrigin } from "@/lib/auth/csrf-utils";
import { AUDIT_ACTIONS, logAuditAction } from "@/lib/auth/audit-logger";
import { getAppBaseUrl } from "@/lib/club-registration/stripe";
import { jsonNoStore } from "@/lib/http/cache-headers";
import {
  invalidOriginResponse,
  requireEquipmentStaff,
} from "@/lib/equipment/api-auth";
import { readJsonBody } from "@/lib/equipment/http";
import { equipmentSupplierPatchSchema } from "@/lib/equipment/schema";
import {
  getEquipmentSupplierOrder,
  updateEquipmentSupplierStatus,
} from "@/lib/equipment/store-supplier";

type RouteContext = { params: Promise<{ id: string }> };

export async function PATCH(req: Request, context: RouteContext) {
  if (!validateOrigin(req)) return invalidOriginResponse();
  const auth = await requireEquipmentStaff();
  if (!auth.ok) return auth.response;
  const json = await readJsonBody(req);
  if (!json.ok) return json.response;
  const parsed = equipmentSupplierPatchSchema.safeParse(json.body);
  if (!parsed.success) {
    return jsonNoStore({ error: "Statut invalide" }, { status: 400 });
  }
  const { id } = await context.params;
  const order = await getEquipmentSupplierOrder(auth.session.db, id);
  if (!order) {
    return jsonNoStore({ error: "Lot introuvable" }, { status: 404 });
  }
  try {
    const supplierOrder = await updateEquipmentSupplierStatus({
      db: auth.session.db,
      order,
      status: parsed.data.status,
      actorUid: auth.session.uid,
      appBaseUrl: getAppBaseUrl(req),
      ...(parsed.data.orderedAt ? { orderedAt: parsed.data.orderedAt } : {}),
      ...(parsed.data.partnerOrderNumber
        ? { partnerOrderNumber: parsed.data.partnerOrderNumber }
        : {}),
      ...(parsed.data.receivedLines
        ? { receivedLines: parsed.data.receivedLines }
        : {}),
    });
    logAuditAction(AUDIT_ACTIONS.EQUIPMENT_SUPPLIER_UPDATED, auth.session.uid, {
      resource: "equipmentSupplierOrder",
      resourceId: supplierOrder.id,
      details: {
        status: supplierOrder.status,
        partnerOrderNumber: supplierOrder.partnerOrderNumber,
      },
      success: true,
    });
    return jsonNoStore({ supplierOrder });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Mise à jour impossible";
    return jsonNoStore({ error: message }, { status: 400 });
  }
}
