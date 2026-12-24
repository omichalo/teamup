export const runtime = "nodejs";

import { validateOrigin } from "@/lib/auth/csrf-utils";
import { jsonNoStore } from "@/lib/http/cache-headers";
import { getAppBaseUrl } from "@/lib/club-registration/stripe";
import { isEquipmentStaff } from "@/lib/equipment/access";
import { canAccessEquipmentOrder } from "@/lib/equipment/access-order";
import {
  invalidOriginResponse,
  requireEquipmentShop,
  requireEquipmentStaff,
} from "@/lib/equipment/api-auth";
import { buildEquipmentInvoicePdf } from "@/lib/equipment/build-invoice-pdf";
import { ensureEquipmentInvoiceIssued } from "@/lib/equipment/ensure-invoice";
import { resolveEquipmentInvoiceSnapshot } from "@/lib/equipment/invoice-snapshot";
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
  if (!order.invoiceNumber) {
    return jsonNoStore({ error: "Facture pas encore émise" }, { status: 409 });
  }
  const issued = await ensureEquipmentInvoiceIssued({
    db: auth.session.db,
    order,
    appBaseUrl: getAppBaseUrl(req),
    actorUid: auth.session.uid,
    sendEmail: false,
  });
  const snapshot = resolveEquipmentInvoiceSnapshot(issued);
  if (!snapshot) {
    return jsonNoStore({ error: "Facture pas encore émise" }, { status: 409 });
  }
  const pdf = await buildEquipmentInvoicePdf(snapshot);
  return equipmentPdfResponse(pdf, `${snapshot.invoiceNumber}.pdf`);
}

export async function POST(req: Request, context: RouteContext) {
  if (!validateOrigin(req)) return invalidOriginResponse();
  const auth = await requireEquipmentStaff();
  if (!auth.ok) return auth.response;
  if (!isEquipmentStaff(auth.session.role)) {
    return jsonNoStore({ error: "Accès refusé" }, { status: 403 });
  }
  const { id } = await context.params;
  const order = await getEquipmentOrder(auth.session.db, id);
  if (!order) {
    return jsonNoStore({ error: "Commande introuvable" }, { status: 404 });
  }
  try {
    const next = await ensureEquipmentInvoiceIssued({
      db: auth.session.db,
      order,
      appBaseUrl: getAppBaseUrl(req),
      actorUid: auth.session.uid,
      sendEmail: true,
      force: true,
    });
    return jsonNoStore({ order: next });
  } catch (error) {
    console.error("[equipment] invoice", error);
    return jsonNoStore({ error: "Facture impossible" }, { status: 500 });
  }
}
