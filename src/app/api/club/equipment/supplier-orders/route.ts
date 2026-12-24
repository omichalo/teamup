export const runtime = "nodejs";

import { validateOrigin } from "@/lib/auth/csrf-utils";
import { jsonNoStore } from "@/lib/http/cache-headers";
import {
  invalidOriginResponse,
  requireEquipmentStaff,
} from "@/lib/equipment/api-auth";
import { readJsonBody } from "@/lib/equipment/http";
import { equipmentSupplierWriteSchema } from "@/lib/equipment/schema";
import {
  splitSupplierLines,
  withPartnerSku,
} from "@/lib/equipment/dispatch";
import { listEquipmentOrders } from "@/lib/equipment/store-orders";
import { listEquipmentProducts } from "@/lib/equipment/store-products";
import { listStockRecords, sellableQty } from "@/lib/equipment/store-stock";
import {
  collectToOrderLines,
  createEquipmentSupplierOrder,
  listEquipmentSupplierOrders,
} from "@/lib/equipment/store-supplier";

export async function GET() {
  const auth = await requireEquipmentStaff();
  if (!auth.ok) return auth.response;
  const [supplierOrders, orders, stock, products] = await Promise.all([
    listEquipmentSupplierOrders(auth.session.db),
    listEquipmentOrders(auth.session.db),
    listStockRecords(auth.session.db),
    listEquipmentProducts(auth.session.db, { includeInactive: true }),
  ]);
  const sellableBySku: Record<string, number> = {};
  for (const record of stock) {
    sellableBySku[record.sku] = sellableQty(record);
  }
  const toOrder = withPartnerSku(
    collectToOrderLines(orders, {
      openLots: supplierOrders,
      sellableBySku,
    }),
    products
  );
  const split = splitSupplierLines(toOrder, products, "rgsport");
  return jsonNoStore({
    supplierOrders: supplierOrders.map((order) => ({
      ...order,
      lines: withPartnerSku(order.lines, products),
    })),
    toOrder: split.partnerLines,
    otherToOrder: split.otherLines,
  });
}

export async function POST(req: Request) {
  if (!validateOrigin(req)) return invalidOriginResponse();
  const auth = await requireEquipmentStaff();
  if (!auth.ok) return auth.response;
  const json = await readJsonBody(req);
  if (!json.ok) return json.response;
  const parsed = equipmentSupplierWriteSchema.safeParse(json.body);
  if (!parsed.success) {
    return jsonNoStore({ error: "Lot fournisseur invalide" }, { status: 400 });
  }
  const products = await listEquipmentProducts(auth.session.db, {
    includeInactive: true,
  });
  const supplierOrder = await createEquipmentSupplierOrder(auth.session.db, {
    lines: withPartnerSku(parsed.data.lines, products),
    notes: parsed.data.notes,
    partnerId: parsed.data.partnerId,
  });
  return jsonNoStore({ supplierOrder }, { status: 201 });
}
