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
import { readJsonBody } from "@/lib/equipment/http";
import { importRgSportPhotos } from "@/lib/equipment/import-rgsport-photos";

const bodySchema = z.object({
  limit: z.number().int().min(1).max(8).optional(),
  excludeIds: z.array(z.string().trim().min(1).max(80)).max(200).optional(),
  productIds: z.array(z.string().trim().min(1).max(80)).max(20).optional(),
});

export async function POST(req: Request) {
  if (!validateOrigin(req)) return invalidOriginResponse();
  const auth = await requireEquipmentStaff("catalog");
  if (!auth.ok) return auth.response;
  const rate = checkRateLimit(
    `equipment-rgsport-photos:${auth.session.uid}`,
    40,
    15 * 60 * 1000
  );
  if (!rate.allowed) {
    return jsonNoStore(
      { error: "Trop d’imports photo RG Sport" },
      { status: 429 }
    );
  }
  const json = await readJsonBody(req);
  if (!json.ok) return json.response;
  const parsed = bodySchema.safeParse(json.body ?? {});
  if (!parsed.success) {
    return jsonNoStore({ error: "Demande d’import invalide" }, { status: 400 });
  }
  try {
    const result = await importRgSportPhotos(auth.session.db, auth.session.uid, {
      ...(parsed.data.limit != null ? { limit: parsed.data.limit } : {}),
      ...(parsed.data.excludeIds ? { excludeIds: parsed.data.excludeIds } : {}),
      ...(parsed.data.productIds ? { productIds: parsed.data.productIds } : {}),
    });
    logAuditAction(AUDIT_ACTIONS.EQUIPMENT_PHOTOS_IMPORTED, auth.session.uid, {
      resource: "equipmentProduct",
      details: {
        imported: result.imported,
        skipped: result.skipped,
        failed: result.failed,
      },
      success: true,
    });
    return jsonNoStore(result);
  } catch (error) {
    console.error("[equipment] rgsport photos", error);
    return jsonNoStore(
      { error: "Import des photos RG Sport impossible" },
      { status: 502 }
    );
  }
}
