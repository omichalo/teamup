export const runtime = "nodejs";

import { validateOrigin } from "@/lib/auth/csrf-utils";
import { AUDIT_ACTIONS, logAuditAction } from "@/lib/auth/audit-logger";
import { fetchUserDisplayName } from "@/lib/auth/resolve-display-name";
import { jsonNoStore } from "@/lib/http/cache-headers";
import { getAppBaseUrl } from "@/lib/club-registration/stripe";
import { reconcileEquipmentOrdersStripePayments } from "@/lib/equipment/confirm-stripe-checkout";
import { canAccessEquipmentBackoffice } from "@/lib/equipment/access";
import { isStaffOrderForMember } from "@/lib/equipment/card-checkout";
import {
  invalidOriginResponse,
  requireEquipmentShop,
} from "@/lib/equipment/api-auth";
import { equipmentErrorMessage } from "@/lib/equipment/errors";
import { readJsonBody } from "@/lib/equipment/http";
import {
  findEquipmentPickupSite,
  listEquipmentPickupSites,
} from "@/lib/equipment/pickup-sites";
import { resolveEquipmentBeneficiary } from "@/lib/equipment/resolve-beneficiary";
import { equipmentOrderCreateSchema } from "@/lib/equipment/schema";
import { sendEquipmentOrderConfirmationEmail } from "@/lib/equipment/send-order-email";
import {
  createEquipmentOrder,
  listEquipmentOrders,
} from "@/lib/equipment/store-orders";

export async function GET(req: Request) {
  const auth = await requireEquipmentShop();
  if (!auth.ok) return auth.response;
  const manage =
    new URL(req.url).searchParams.get("scope") === "manage" &&
    canAccessEquipmentBackoffice(auth.session.role);
  try {
    const orders = await reconcileEquipmentOrdersStripePayments({
      db: auth.session.db,
      orders: await listEquipmentOrders(
        auth.session.db,
        manage ? undefined : { uid: auth.session.uid }
      ),
      appBaseUrl: getAppBaseUrl(req),
      actorUid: auth.session.uid,
    });
    return jsonNoStore({ orders });
  } catch (error) {
    console.error("[equipment] list orders", error);
    return jsonNoStore({ error: "Commandes indisponibles" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  if (!validateOrigin(req)) return invalidOriginResponse();
  const auth = await requireEquipmentShop();
  if (!auth.ok) return auth.response;
  const json = await readJsonBody(req);
  if (!json.ok) return json.response;
  const parsed = equipmentOrderCreateSchema.safeParse(json.body);
  if (!parsed.success) {
    return jsonNoStore({ error: "Commande invalide" }, { status: 400 });
  }
  try {
    const placedByName =
      (await fetchUserDisplayName(auth.session.db, auth.session.uid, {
        tokenName: auth.session.tokenName,
        email: auth.session.email,
      })) ?? "Adhérent";
    const beneficiary = await resolveEquipmentBeneficiary({
      db: auth.session.db,
      actorUid: auth.session.uid,
      actorRole: auth.session.role,
      actorName: placedByName,
      actorEmail: auth.session.email,
      registrationId: parsed.data.registrationId ?? null,
    });
    const pickupSite = findEquipmentPickupSite(
      await listEquipmentPickupSites(),
      parsed.data.pickupSiteId
    );
    if (!pickupSite) {
      return jsonNoStore({ error: "Choisis le site de retrait" }, { status: 400 });
    }
    const paymentMode = isStaffOrderForMember({
      role: auth.session.role,
      registrationId: beneficiary.registrationId,
      actorUid: auth.session.uid,
      beneficiaryUid: beneficiary.uid,
    })
      ? "pay_later"
      : parsed.data.paymentMode;
    const order = await createEquipmentOrder({
      db: auth.session.db,
      items: parsed.data.items,
      paymentMode,
      notes: parsed.data.notes,
      beneficiary,
      placedByUid: auth.session.uid,
      placedByRole: auth.session.role,
      placedByName,
      pickupSiteId: pickupSite.id,
      pickupSiteLabel: pickupSite.displayLabel,
    });
    logAuditAction(AUDIT_ACTIONS.EQUIPMENT_ORDER_CREATED, auth.session.uid, {
      resource: "equipmentOrder",
      resourceId: order.id,
      details: {
        paymentMode: order.paymentMode,
        totalCents: order.totalCents,
        beneficiaryRegistrationId: order.beneficiaryRegistrationId,
        pickupSiteId: order.pickupSiteId,
      },
      success: true,
    });
    try {
      await sendEquipmentOrderConfirmationEmail({
        order,
        appBaseUrl: getAppBaseUrl(req),
      });
    } catch (emailError) {
      console.error("[equipment] order confirmation email", emailError);
    }
    return jsonNoStore({ order }, { status: 201 });
  } catch (error) {
    return jsonNoStore(
      { error: equipmentErrorMessage(error, "Commande impossible") },
      { status: 400 }
    );
  }
}
