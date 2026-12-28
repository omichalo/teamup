export const runtime = "nodejs";

import { jsonNoStore } from "@/lib/http/cache-headers";
import { requireEquipmentStaff } from "@/lib/equipment/api-auth";
import { listStockMovements } from "@/lib/equipment/store-stock";

export async function GET() {
  const auth = await requireEquipmentStaff();
  if (!auth.ok) return auth.response;
  const movements = await listStockMovements(auth.session.db);
  return jsonNoStore({ movements });
}
