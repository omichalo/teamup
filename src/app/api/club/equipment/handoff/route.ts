export const runtime = "nodejs";

import { jsonNoStore } from "@/lib/http/cache-headers";
import { getAppBaseUrl } from "@/lib/club-registration/stripe";
import { requireEquipmentStaff } from "@/lib/equipment/api-auth";
import { reconcileEquipmentOrdersStripePayments } from "@/lib/equipment/confirm-stripe-checkout";
import { buildHandoffSites } from "@/lib/equipment/dispatch";
import { listEquipmentOrders } from "@/lib/equipment/store-orders";

export async function GET(req: Request) {
  const auth = await requireEquipmentStaff();
  if (!auth.ok) return auth.response;
  const orders = await reconcileEquipmentOrdersStripePayments({
    db: auth.session.db,
    orders: await listEquipmentOrders(auth.session.db),
    appBaseUrl: getAppBaseUrl(req),
    actorUid: auth.session.uid,
  });
  return jsonNoStore({ sites: buildHandoffSites(orders) });
}
