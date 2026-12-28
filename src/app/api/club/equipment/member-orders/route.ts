export const runtime = "nodejs";

import { getEquipmentReleaseMode } from "@/lib/equipment/release-mode-server";
import { cookies } from "next/headers";
import { jsonNoStore } from "@/lib/http/cache-headers";
import { adminAuth, getFirestoreAdmin } from "@/lib/firebase-admin";
import { resolveRole } from "@/lib/auth/roles";
import { COLLECTION } from "@/lib/club-registration/list-registrations";
import { effectiveLinkedAccountUids } from "@/lib/club-registration/effective-linked-accounts";
import { canViewClubRegistration } from "@/lib/club-registration/registration-access";
import { formatPersonDisplayName } from "@/lib/shared/person-name-format";
import type { AttendanceLinkedRegistration } from "@/lib/equipment/attendance-handover";
import {
  equipmentOrderBelongsToRegistration,
  toMemberEquipmentOrderItem,
} from "@/lib/equipment/member-orders";
import { listLinkedEquipmentBeneficiaries } from "@/lib/equipment/resolve-beneficiary";
import { listEquipmentOrders } from "@/lib/equipment/store-orders";

/** GET /api/club/equipment/member-orders?registrationId= */
export async function GET(req: Request) {
  if ((await getEquipmentReleaseMode()) !== "open") {
    return jsonNoStore({ error: "Boutique indisponible" }, { status: 404 });
  }
  try {
    const cookieStore = await cookies();
    const sessionCookie = cookieStore.get("__session")?.value;
    if (!sessionCookie) {
      return jsonNoStore({ error: "Authentification requise" }, { status: 401 });
    }

    const decoded = await adminAuth.verifySessionCookie(sessionCookie, true);
    const role = resolveRole(decoded.role as string | undefined);
    const registrationId =
      new URL(req.url).searchParams.get("registrationId")?.trim() ?? "";
    if (!registrationId) {
      return jsonNoStore({ error: "Dossier requis" }, { status: 400 });
    }

    const db = getFirestoreAdmin();
    const snap = await db.collection(COLLECTION).doc(registrationId).get();
    if (!snap.exists) {
      return jsonNoStore({ error: "Dossier introuvable" }, { status: 404 });
    }
    const data = (snap.data() ?? {}) as Record<string, unknown>;
    const linkedAccountUids = effectiveLinkedAccountUids(data);
    if (!canViewClubRegistration(role, linkedAccountUids, decoded.uid)) {
      return jsonNoStore({ error: "Accès refusé" }, { status: 403 });
    }

    const orders = await listEquipmentOrders(db);
    const linkedByUid: Record<string, AttendanceLinkedRegistration[]> = {};
    const uids = [
      ...new Set(
        orders
          .filter(
            (order) => !order.beneficiaryRegistrationId && order.beneficiaryUid
          )
          .map((order) => order.beneficiaryUid as string)
      ),
    ];
    await Promise.all(
      uids.map(async (uid) => {
        const linked = await listLinkedEquipmentBeneficiaries(db, uid);
        linkedByUid[uid] = linked
          .filter((item) => item.registrationId)
          .map((item) => ({
            registrationId: item.registrationId as string,
            name: item.name,
          }));
      })
    );

    const firstName = typeof data.firstName === "string" ? data.firstName : "";
    const lastName = typeof data.lastName === "string" ? data.lastName : "";
    const registrationName =
      formatPersonDisplayName(firstName, lastName) || registrationId;

    const items = orders
      .filter((order) =>
        equipmentOrderBelongsToRegistration({
          order,
          registrationId,
          linkedByUid,
        })
      )
      .map((order) =>
        toMemberEquipmentOrderItem({
          order,
          role,
          uid: decoded.uid,
        })
      );

    return jsonNoStore({
      registrationName,
      orders: items,
    });
  } catch (error) {
    console.error("[equipment] member orders", error);
    return jsonNoStore(
      { error: "Commandes matériel indisponibles" },
      { status: 500 }
    );
  }
}
