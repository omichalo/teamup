export const runtime = "nodejs";

import { validateOrigin } from "@/lib/auth/csrf-utils";
import { checkRateLimit } from "@/lib/auth/rate-limit";
import { AUDIT_ACTIONS, logAuditAction } from "@/lib/auth/audit-logger";
import { jsonNoStore } from "@/lib/http/cache-headers";
import { getAppBaseUrl } from "@/lib/club-registration/stripe";
import {
  invalidOriginResponse,
  requireEquipmentPayment,
} from "@/lib/equipment/api-auth";
import { equipmentErrorMessage } from "@/lib/equipment/errors";
import {
  canRemindEquipmentPayment,
  sendEquipmentPaymentReminderEmail,
} from "@/lib/equipment/send-payment-reminder-email";
import { getEquipmentOrder } from "@/lib/equipment/store-orders";

type RouteContext = { params: Promise<{ id: string }> };

export async function POST(req: Request, context: RouteContext) {
  if (!validateOrigin(req)) return invalidOriginResponse();
  const auth = await requireEquipmentPayment();
  if (!auth.ok) return auth.response;
  const { id } = await context.params;
  const order = await getEquipmentOrder(auth.session.db, id);
  if (!order) {
    return jsonNoStore({ error: "Commande introuvable" }, { status: 404 });
  }
  const blocked = canRemindEquipmentPayment(order);
  if (blocked) {
    return jsonNoStore({ error: blocked }, { status: 400 });
  }
  const rate = checkRateLimit(
    `equipment-remind:${auth.session.uid}:${id}`,
    3,
    15 * 60 * 1000
  );
  if (!rate.allowed) {
    return jsonNoStore(
      {
        error:
          "Relance déjà envoyée récemment. Réessayez dans quelques minutes.",
      },
      { status: 429 }
    );
  }
  try {
    await sendEquipmentPaymentReminderEmail({
      order,
      appBaseUrl: getAppBaseUrl(req),
    });
    logAuditAction(AUDIT_ACTIONS.EQUIPMENT_PAYMENT_REMINDED, auth.session.uid, {
      resource: "equipmentOrder",
      resourceId: order.id,
      details: { orderNumber: order.orderNumber, status: order.status },
      success: true,
    });
    return jsonNoStore({ ok: true });
  } catch (error) {
    return jsonNoStore(
      { error: equipmentErrorMessage(error, "Relance impossible") },
      { status: 400 }
    );
  }
}
