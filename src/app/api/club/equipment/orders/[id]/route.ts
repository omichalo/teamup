export const runtime = "nodejs";

import { validateOrigin } from "@/lib/auth/csrf-utils";
import { AUDIT_ACTIONS, logAuditAction } from "@/lib/auth/audit-logger";
import { jsonNoStore } from "@/lib/http/cache-headers";
import { getAppBaseUrl } from "@/lib/club-registration/stripe";
import { isEquipmentStaff } from "@/lib/equipment/access";
import { canAccessEquipmentOrder } from "@/lib/equipment/access-order";
import {
  invalidOriginResponse,
  requireEquipmentShop,
} from "@/lib/equipment/api-auth";
import { equipmentErrorMessage } from "@/lib/equipment/errors";
import { closeEquipmentCheckout } from "@/lib/equipment/close-checkout";
import { reconcileEquipmentOrderStripePayment } from "@/lib/equipment/confirm-stripe-checkout";
import { applyEquipmentReceiptDispatch } from "@/lib/equipment/dispatch-receipt";
import { settleEquipmentOrderDocuments } from "@/lib/equipment/settle-documents";
import { readJsonBody } from "@/lib/equipment/http";
import {
  findEquipmentPickupSite,
  listEquipmentPickupSites,
} from "@/lib/equipment/pickup-sites";
import { equipmentOrderPatchSchema } from "@/lib/equipment/schema";
import {
  fulfillWaitingEquipmentLines,
  getEquipmentOrder,
  pickedStockReturns,
  setEquipmentOrderPickupSite,
  takeEquipmentOrderFromStock,
  updateEquipmentOrderStatus,
} from "@/lib/equipment/store-orders";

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
  const reconciled = await reconcileEquipmentOrderStripePayment({
    db: auth.session.db,
    order,
    appBaseUrl: getAppBaseUrl(req),
    actorUid: auth.session.uid,
  });
  const settled = await settleEquipmentOrderDocuments({
    db: auth.session.db,
    order: reconciled,
    appBaseUrl: getAppBaseUrl(req),
    actorUid: auth.session.uid,
    sendEmail: false,
  });
  return jsonNoStore({ order: settled });
}

export async function PATCH(req: Request, context: RouteContext) {
  if (!validateOrigin(req)) return invalidOriginResponse();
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
  const json = await readJsonBody(req);
  if (!json.ok) return json.response;
  const parsed = equipmentOrderPatchSchema.safeParse(json.body);
  if (!parsed.success) {
    return jsonNoStore({ error: "Mise à jour invalide" }, { status: 400 });
  }
  const staff = isEquipmentStaff(auth.session.role);
  try {
    let next = order;
    if (parsed.data.takeFromStock) {
      if (!staff) return jsonNoStore({ error: "Accès refusé" }, { status: 403 });
      const previousStatus = next.status;
      next = await takeEquipmentOrderFromStock({
        db: auth.session.db,
        order: next,
        actorUid: auth.session.uid,
      });
      if (previousStatus !== "ready" && next.status === "ready") {
        next = await settleEquipmentOrderDocuments({
          db: auth.session.db,
          order: next,
          appBaseUrl: getAppBaseUrl(req),
          actorUid: auth.session.uid,
          sendEmail: true,
          notifyReady: true,
        });
      }
    }
    if (parsed.data.fulfillWaiting) {
      if (!staff) return jsonNoStore({ error: "Accès refusé" }, { status: 403 });
      const previousStatus = next.status;
      next = await fulfillWaitingEquipmentLines({
        db: auth.session.db,
        order: next,
        actorUid: auth.session.uid,
      });
      if (previousStatus !== "ready" && next.status === "ready") {
        next = await settleEquipmentOrderDocuments({
          db: auth.session.db,
          order: next,
          appBaseUrl: getAppBaseUrl(req),
          actorUid: auth.session.uid,
          sendEmail: true,
          notifyReady: true,
        });
      }
    }
    if (parsed.data.pickupSiteId) {
      if (!staff) return jsonNoStore({ error: "Accès refusé" }, { status: 403 });
      const pickupSite = findEquipmentPickupSite(
        await listEquipmentPickupSites(),
        parsed.data.pickupSiteId
      );
      if (!pickupSite) {
        return jsonNoStore({ error: "Site de retrait inconnu" }, { status: 400 });
      }
      next = await setEquipmentOrderPickupSite({
        db: auth.session.db,
        order: next,
        pickupSiteId: pickupSite.id,
        pickupSiteLabel: pickupSite.displayLabel,
      });
    }
    if (parsed.data.status) {
      const memberCancel =
        parsed.data.status === "cancelled" &&
        order.status === "submitted" &&
        order.paymentStatus === "unpaid";
      if (!staff && !memberCancel) {
        return jsonNoStore({ error: "Accès refusé" }, { status: 403 });
      }
      if (parsed.data.status === "cancelled") {
        next = await closeEquipmentCheckout({ db: auth.session.db, order: next, appBaseUrl: getAppBaseUrl(req), actorUid: auth.session.uid });
      }
      next = await updateEquipmentOrderStatus({
        db: auth.session.db,
        order: next,
        status: parsed.data.status,
        memberCancellationOnly: !staff,
        actorUid: auth.session.uid,
      });
      if (next.status === "cancelled") {
        const returned = pickedStockReturns(next);
        if (returned.length > 0) {
          await applyEquipmentReceiptDispatch({
            db: auth.session.db,
            received: returned,
            actorUid: auth.session.uid,
            appBaseUrl: getAppBaseUrl(req),
          });
        }
      }
      if (next.status === "ready" || next.status === "cancelled") {
        next = await settleEquipmentOrderDocuments({
          db: auth.session.db,
          order: next,
          appBaseUrl: getAppBaseUrl(req),
          actorUid: auth.session.uid,
          sendEmail: true,
          notifyReady: next.status === "ready",
        });
      }
    }
    logAuditAction(AUDIT_ACTIONS.EQUIPMENT_ORDER_UPDATED, auth.session.uid, {
      resource: "equipmentOrder",
      resourceId: next.id,
      details: { status: next.status, pickupSiteId: next.pickupSiteId },
      success: true,
    });
    return jsonNoStore({ order: next });
  } catch (error) {
    return jsonNoStore(
      { error: equipmentErrorMessage(error, "Mise à jour impossible") },
      { status: 400 }
    );
  }
}
