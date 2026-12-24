export const runtime = "nodejs";

import { jsonNoStore } from "@/lib/http/cache-headers";
import { getAppBaseUrl } from "@/lib/club-registration/stripe";
import { canAccessEquipmentOrder } from "@/lib/equipment/access-order";
import { requireEquipmentShop } from "@/lib/equipment/api-auth";
import { buildEquipmentReceiptPdf } from "@/lib/equipment/build-receipt-pdf";
import { ensureEquipmentReceiptIssued } from "@/lib/equipment/ensure-receipt";
import { equipmentPdfResponse } from "@/lib/equipment/pdf-response";
import { getEquipmentOrder } from "@/lib/equipment/store-orders";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(req: Request, context: RouteContext) {
  const auth = await requireEquipmentShop();
  if (!auth.ok) return auth.response;
  const { id } = await context.params;
  const order = await getEquipmentOrder(auth.session.db, id);
  if (
    !order ||
    !canAccessEquipmentOrder({
      role: auth.session.role,
      uid: auth.session.uid,
      order,
    })
  ) {
    return jsonNoStore({ error: "Commande introuvable" }, { status: 404 });
  }
  if (order.paymentStatus !== "paid") {
    return jsonNoStore({ error: "Reçu disponible après règlement" }, { status: 409 });
  }
  const issued = await ensureEquipmentReceiptIssued({
    db: auth.session.db,
    order,
    appBaseUrl: getAppBaseUrl(req),
    actorUid: auth.session.uid,
    sendEmail: false,
  });
  if (!issued.receiptNumber) {
    return jsonNoStore({ error: "Reçu indisponible" }, { status: 409 });
  }
  const pdf = await buildEquipmentReceiptPdf(issued);
  return equipmentPdfResponse(pdf, `${issued.receiptNumber}.pdf`);
}
