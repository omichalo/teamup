export const runtime = "nodejs";

import { jsonNoStore } from "@/lib/http/cache-headers";
import { requireEquipmentStaff } from "@/lib/equipment/api-auth";
import {
  attendanceHandoverRegistrationIds,
  isAttendanceReadyOrder,
  toAttendanceHandover,
  type AttendanceLinkedRegistration,
} from "@/lib/equipment/attendance-handover";
import { listLinkedEquipmentBeneficiaries } from "@/lib/equipment/resolve-beneficiary";
import { listEquipmentOrders } from "@/lib/equipment/store-orders";

/** GET /api/club/equipment/attendance-handover?siteId= */
export async function GET(req: Request) {
  const auth = await requireEquipmentStaff();
  if (!auth.ok) return auth.response;
  const siteId = new URL(req.url).searchParams.get("siteId")?.trim() ?? "";
  if (!siteId) {
    return jsonNoStore({ error: "Gymnase requis" }, { status: 400 });
  }
  try {
    const ready = (await listEquipmentOrders(auth.session.db)).filter((order) =>
      isAttendanceReadyOrder(order, siteId)
    );
    const linkedByUid: Record<string, AttendanceLinkedRegistration[]> = {};
    const uids = [
      ...new Set(
        ready
          .filter((order) => !order.beneficiaryRegistrationId && order.beneficiaryUid)
          .map((order) => order.beneficiaryUid as string)
      ),
    ];
    await Promise.all(
      uids.map(async (uid) => {
        const linked = await listLinkedEquipmentBeneficiaries(
          auth.session.db,
          uid
        );
        linkedByUid[uid] = linked
          .filter((item) => item.registrationId)
          .map((item) => ({
            registrationId: item.registrationId as string,
            name: item.name,
          }));
      })
    );
    const orders = ready
      .map((order) =>
        toAttendanceHandover(
          order,
          attendanceHandoverRegistrationIds({
            beneficiaryRegistrationId: order.beneficiaryRegistrationId,
            beneficiaryUid: order.beneficiaryUid,
            beneficiaryName: order.beneficiaryName,
            linkedByUid,
          })
        )
      )
      .filter((item) => item.registrationIds.length > 0);
    return jsonNoStore({ orders });
  } catch (error) {
    console.error("[equipment] attendance handover", error);
    return jsonNoStore(
      { error: "Matériel à remettre indisponible" },
      { status: 500 }
    );
  }
}
