export const runtime = "nodejs";

import { jsonNoStore } from "@/lib/http/cache-headers";
import { canOrderEquipmentForMember } from "@/lib/equipment/access";
import { requireEquipmentShop } from "@/lib/equipment/api-auth";
import {
  listEquipmentPickupSites,
  readRegistrationMainSectionId,
  suggestEquipmentPickupSiteId,
} from "@/lib/equipment/pickup-sites";
import { listEligibleLinkedEquipmentBeneficiaries } from "@/lib/equipment/resolve-beneficiary";
import { effectiveLinkedAccountUids } from "@/lib/club-registration/effective-linked-accounts";
import { COLLECTION } from "@/lib/club-registration/list-registrations";

export async function GET(req: Request) {
  const auth = await requireEquipmentShop();
  if (!auth.ok) return auth.response;

  const sites = await listEquipmentPickupSites();
  const registrationId =
    new URL(req.url).searchParams.get("registrationId")?.trim() || null;

  let sectionId: string | null = null;
  if (registrationId) {
    const snap = await auth.session.db.collection(COLLECTION).doc(registrationId).get();
    if (snap.exists) {
      const data = snap.data() as Record<string, unknown>;
      const linked = effectiveLinkedAccountUids(data);
      const staff = canOrderEquipmentForMember(auth.session.role);
      if (staff || linked.includes(auth.session.uid)) {
        sectionId = await readRegistrationMainSectionId(
          auth.session.db,
          registrationId
        );
      }
    }
  } else {
    const linked = await listEligibleLinkedEquipmentBeneficiaries(
      auth.session.db,
      auth.session.uid
    );
    if (linked.length === 1 && linked[0]?.registrationId) {
      sectionId = await readRegistrationMainSectionId(
        auth.session.db,
        linked[0].registrationId
      );
    }
  }

  return jsonNoStore({
    sites,
    suggestedSiteId: suggestEquipmentPickupSiteId(sites, sectionId),
  });
}
