export const runtime = "nodejs";

import { z } from "zod";
import { validateOrigin } from "@/lib/auth/csrf-utils";
import { checkRateLimit } from "@/lib/auth/rate-limit";
import { AUDIT_ACTIONS, logAuditAction } from "@/lib/auth/audit-logger";
import { jsonNoStore } from "@/lib/http/cache-headers";
import {
  invalidOriginResponse,
  requireEquipmentStaff,
} from "@/lib/equipment/api-auth";
import { attachRgSportPartner } from "@/lib/equipment/attach-rgsport-partner";
import { equipmentErrorMessage } from "@/lib/equipment/errors";
import { readJsonBody } from "@/lib/equipment/http";

const bodySchema = z.object({
  partnerId: z.literal("rgsport"),
  productRef: z.string().trim().min(1).max(80),
});

type RouteContext = { params: Promise<{ id: string }> };

export async function POST(req: Request, context: RouteContext) {
  if (!validateOrigin(req)) return invalidOriginResponse();
  const auth = await requireEquipmentStaff("catalog");
  if (!auth.ok) return auth.response;
  const rate = checkRateLimit(
    `equipment-rgsport-attach:${auth.session.uid}`,
    40,
    15 * 60 * 1000
  );
  if (!rate.allowed) {
    return jsonNoStore(
      { error: "Trop de rattachements RG Sport" },
      { status: 429 }
    );
  }
  const { id } = await context.params;
  const json = await readJsonBody(req);
  if (!json.ok) return json.response;
  const parsed = bodySchema.safeParse(json.body);
  if (!parsed.success) {
    return jsonNoStore({ error: "Rattachement invalide" }, { status: 400 });
  }
  try {
    const product = await attachRgSportPartner({
      db: auth.session.db,
      productId: id,
      productRef: parsed.data.productRef,
      actorUid: auth.session.uid,
    });
    logAuditAction(AUDIT_ACTIONS.EQUIPMENT_PRODUCT_UPSERTED, auth.session.uid, {
      resource: "equipmentProduct",
      resourceId: product.id,
      details: { partnerId: "rgsport", productRef: parsed.data.productRef },
      success: true,
    });
    return jsonNoStore({ product });
  } catch (error) {
    return jsonNoStore(
      { error: equipmentErrorMessage(error, "Rattachement impossible") },
      { status: 400 }
    );
  }
}
