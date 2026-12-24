import type { Firestore } from "firebase-admin/firestore";
import { COLLECTION } from "@/lib/club-registration/list-registrations";
import { isRejectedRegistration } from "@/lib/attendance/alerts";
import { formatPersonDisplayName } from "@/lib/shared/person-name-format";

export type EquipmentMemberHit = {
  registrationId: string;
  displayName: string;
  email: string;
};

const SCAN_LIMIT = 800;

export async function listEquipmentMemberCatalog(
  db: Firestore
): Promise<EquipmentMemberHit[]> {
  const snap = await db
    .collection(COLLECTION)
    .orderBy("submittedAt", "desc")
    .limit(SCAN_LIMIT)
    .get();
  const hits: EquipmentMemberHit[] = [];
  for (const doc of snap.docs) {
    const data = doc.data() as Record<string, unknown>;
    if (isRejectedRegistration(data)) continue;
    const firstName = typeof data.firstName === "string" ? data.firstName : "";
    const lastName = typeof data.lastName === "string" ? data.lastName : "";
    if (!firstName && !lastName) continue;
    hits.push({
      registrationId: doc.id,
      displayName: formatPersonDisplayName(firstName, lastName) || doc.id,
      email: typeof data.adherentEmail === "string" ? data.adherentEmail : "",
    });
  }
  return hits;
}
