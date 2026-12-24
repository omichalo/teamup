export const runtime = "nodejs";

import { jsonNoStore } from "@/lib/http/cache-headers";
import { requireEquipmentStaff } from "@/lib/equipment/api-auth";
import { listEquipmentMemberCatalog } from "@/lib/equipment/member-catalog";

export async function GET() {
  const auth = await requireEquipmentStaff();
  if (!auth.ok) return auth.response;
  const members = await listEquipmentMemberCatalog(auth.session.db);
  return jsonNoStore({ members });
}
