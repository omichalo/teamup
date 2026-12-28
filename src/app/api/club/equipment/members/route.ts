export const runtime = "nodejs";

import { jsonNoStore } from "@/lib/http/cache-headers";
import { getActiveRegistrationConfig } from "@/lib/club-registration-config/store";
import { requireEquipmentStaff } from "@/lib/equipment/api-auth";
import { listEquipmentMemberCatalog } from "@/lib/equipment/member-catalog";

export async function GET() {
  const auth = await requireEquipmentStaff();
  if (!auth.ok) return auth.response;
  const seasonLabel = (await getActiveRegistrationConfig()).meta.seasonLabel;
  const members = await listEquipmentMemberCatalog(
    auth.session.db,
    seasonLabel
  );
  return jsonNoStore({ members });
}
