export const runtime = "nodejs";

import { validateOrigin } from "@/lib/auth/csrf-utils";
import { AUDIT_ACTIONS, logAuditAction } from "@/lib/auth/audit-logger";
import { jsonNoStore } from "@/lib/http/cache-headers";
import { getAppBaseUrl } from "@/lib/club-registration/stripe";
import {
  invalidOriginResponse,
  requireEquipmentStaff,
} from "@/lib/equipment/api-auth";
import { applyEquipmentReceiptDispatch } from "@/lib/equipment/dispatch-receipt";
import { readJsonBody } from "@/lib/equipment/http";
import { equipmentStockWriteSchema } from "@/lib/equipment/schema";
import { getEquipmentProduct } from "@/lib/equipment/store-products";
import {
  applyStockMutation,
  getStockRecord,
  listStockRecords,
  setStockAvailable,
} from "@/lib/equipment/store-stock";

export async function GET() {
  const auth = await requireEquipmentStaff();
  if (!auth.ok) return auth.response;
  const stock = await listStockRecords(auth.session.db);
  return jsonNoStore({ stock });
}

export async function POST(req: Request) {
  if (!validateOrigin(req)) return invalidOriginResponse();
  const auth = await requireEquipmentStaff();
  if (!auth.ok) return auth.response;
  const json = await readJsonBody(req);
  if (!json.ok) return json.response;
  const parsed = equipmentStockWriteSchema.safeParse(json.body);
  if (!parsed.success) {
    return jsonNoStore({ error: "Stock invalide" }, { status: 400 });
  }
  try {
    const product = await getEquipmentProduct(
      auth.session.db,
      parsed.data.productId
    );
    if (!product) {
      return jsonNoStore({ error: "Article introuvable" }, { status: 404 });
    }
    if (!product.tracksStock) {
      return jsonNoStore(
        { error: "Cette prestation n’a pas de stock" },
        { status: 409 }
      );
    }
    const previous = await getStockRecord(
      auth.session.db,
      parsed.data.productId,
      parsed.data.variantId
    );
    const inboundWrite = parsed.data.mode === "inbound";
    const record =
      parsed.data.mode === "inbound"
        ? await applyStockMutation(auth.session.db, {
            productId: parsed.data.productId,
            variantId: parsed.data.variantId,
            kind: "inbound",
            quantity: parsed.data.quantity,
            reason: parsed.data.reason,
            actorUid: auth.session.uid,
          })
        : await setStockAvailable(auth.session.db, {
            productId: parsed.data.productId,
            variantId: parsed.data.variantId,
            available: parsed.data.available,
            actorUid: auth.session.uid,
            reason: parsed.data.reason,
          });
    const inbound = record.available - (previous?.available ?? 0);
    if (inbound > 0) {
      await applyEquipmentReceiptDispatch({
        db: auth.session.db,
        received: [
          {
            productId: parsed.data.productId,
            variantId: parsed.data.variantId,
            quantity: inbound,
          },
        ],
        actorUid: auth.session.uid,
        appBaseUrl: getAppBaseUrl(req),
      });
    }
    logAuditAction(AUDIT_ACTIONS.EQUIPMENT_STOCK_ADJUSTED, auth.session.uid, {
      resource: "equipmentStock",
      resourceId: record.sku,
      details: {
        available: record.available,
        mode: inboundWrite ? "inbound" : "set",
      },
      success: true,
    });
    const saved =
      (await getStockRecord(
        auth.session.db,
        parsed.data.productId,
        parsed.data.variantId
      )) ?? record;
    return jsonNoStore({ stock: saved });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Stock impossible";
    return jsonNoStore({ error: message }, { status: 400 });
  }
}
