export const runtime = "nodejs";

import { validateOrigin } from "@/lib/auth/csrf-utils";
import { AUDIT_ACTIONS, logAuditAction } from "@/lib/auth/audit-logger";
import { jsonNoStore } from "@/lib/http/cache-headers";
import { getAppBaseUrl } from "@/lib/club-registration/stripe";
import {
  invalidOriginResponse,
  requireEquipmentPayment,
} from "@/lib/equipment/api-auth";
import { readJsonBody } from "@/lib/equipment/http";
import { equipmentPaymentRecordSchema } from "@/lib/equipment/schema";
import { closeEquipmentCheckout } from "@/lib/equipment/close-checkout";
import { settleEquipmentOrderDocuments } from "@/lib/equipment/settle-documents";
import {
  getEquipmentOrder,
  markEquipmentOrderPaid,
} from "@/lib/equipment/store-orders";

type RouteContext = { params: Promise<{ id: string }> };

export async function POST(req: Request, context: RouteContext) {
  if (!validateOrigin(req)) return invalidOriginResponse();
  const auth = await requireEquipmentPayment();
  if (!auth.ok) return auth.response;
  const json = await readJsonBody(req);
  if (!json.ok) return json.response;
  const parsed = equipmentPaymentRecordSchema.safeParse(json.body);
  if (!parsed.success) {
    return jsonNoStore({ error: "Paiement invalide" }, { status: 400 });
  }
  const { id } = await context.params;
  const order = await getEquipmentOrder(auth.session.db, id);
  if (!order) {
    return jsonNoStore({ error: "Commande introuvable" }, { status: 404 });
  }
  try {
    const reconciled = await closeEquipmentCheckout({ db: auth.session.db, order, appBaseUrl: getAppBaseUrl(req), actorUid: auth.session.uid });
    if (reconciled.paymentStatus === "paid") return jsonNoStore({ order: reconciled });
    const paid = await markEquipmentOrderPaid({
      db: auth.session.db,
      order: reconciled,
      method: parsed.data.method,
    });
    const next = await settleEquipmentOrderDocuments({
      db: auth.session.db,
      order: paid,
      appBaseUrl: getAppBaseUrl(req),
      actorUid: auth.session.uid,
      sendEmail: true,
    });
    logAuditAction(AUDIT_ACTIONS.EQUIPMENT_PAYMENT_RECORDED, auth.session.uid, {
      resource: "equipmentOrder",
      resourceId: next.id,
      details: { method: parsed.data.method, totalCents: next.totalCents },
      success: true,
    });
    return jsonNoStore({ order: next });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Encaissement impossible";
    return jsonNoStore({ error: message }, { status: 400 });
  }
}
