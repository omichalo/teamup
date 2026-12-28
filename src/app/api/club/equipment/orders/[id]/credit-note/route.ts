export const runtime = "nodejs";

import { jsonNoStore } from "@/lib/http/cache-headers";
import { getAppBaseUrl } from "@/lib/club-registration/stripe";
import { canAccessEquipmentOrder } from "@/lib/equipment/access-order";
import { requireEquipmentShop } from "@/lib/equipment/api-auth";
import { buildEquipmentCreditNotePdf } from "@/lib/equipment/build-credit-note-pdf";
import { ensureEquipmentCreditNoteIssued } from "@/lib/equipment/ensure-credit-note";
import { ensureEquipmentInvoiceIssued } from "@/lib/equipment/ensure-invoice";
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
  if (order.status !== "cancelled" || !order.invoiceNumber) {
    return jsonNoStore(
      { error: "Avoir disponible après annulation d’une facture" },
      { status: 409 }
    );
  }
  await ensureEquipmentInvoiceIssued({
    db: auth.session.db,
    order,
    appBaseUrl: getAppBaseUrl(req),
    actorUid: auth.session.uid,
    sendEmail: false,
  });
  const issued = await ensureEquipmentCreditNoteIssued({
    db: auth.session.db,
    order,
    appBaseUrl: getAppBaseUrl(req),
    actorUid: auth.session.uid,
    sendEmail: false,
  });
  if (!issued.creditNoteNumber) {
    return jsonNoStore({ error: "Avoir indisponible" }, { status: 409 });
  }
  const pdf = await buildEquipmentCreditNotePdf(issued);
  return equipmentPdfResponse(pdf, `${issued.creditNoteNumber}.pdf`);
}
