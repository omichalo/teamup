export const runtime = "nodejs";

import { jsonNoStore } from "@/lib/http/cache-headers";
import { requireEquipmentShop } from "@/lib/equipment/api-auth";
import { listEligibleLinkedEquipmentBeneficiaries } from "@/lib/equipment/resolve-beneficiary";

export async function GET() {
  const auth = await requireEquipmentShop();
  if (!auth.ok) return auth.response;
  const beneficiaries = await listEligibleLinkedEquipmentBeneficiaries(
    auth.session.db,
    auth.session.uid
  );
  return jsonNoStore({ beneficiaries });
}
