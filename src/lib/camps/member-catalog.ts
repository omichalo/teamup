import type { Firestore } from "firebase-admin/firestore";
import { COLLECTION as REGISTRATIONS_COLLECTION } from "@/lib/club-registration/list-registrations";
import { isRejectedRegistration } from "@/lib/attendance/alerts";
import { formatPersonDisplayName } from "@/lib/shared/person-name-format";
import { CAMP_MEMBER_SEARCH_SCAN_LIMIT } from "./constants";
import { listEnrollmentsForStage } from "./store-enrollments";
import type { CampMemberSearchHit } from "./types";

/**
 * Charge une fois un catalogue léger d'adhérents pour filtrage côté client.
 * Évite un scan Firestore à chaque frappe de la recherche.
 */
export async function listMemberCatalogForCamp(
  db: Firestore,
  stageId: string
): Promise<CampMemberSearchHit[]> {
  const [snap, enrollments] = await Promise.all([
    db
      .collection(REGISTRATIONS_COLLECTION)
      .orderBy("submittedAt", "desc")
      .limit(CAMP_MEMBER_SEARCH_SCAN_LIMIT)
      .get(),
    listEnrollmentsForStage(db, stageId),
  ]);

  const enrolledRegistrationIds = new Set(
    enrollments
      .map((e) => e.registrationId)
      .filter((id): id is string => typeof id === "string" && id.length > 0)
  );

  const hits: CampMemberSearchHit[] = [];
  for (const doc of snap.docs) {
    const data = doc.data() as Record<string, unknown>;
    if (isRejectedRegistration(data)) continue;

    const firstName = typeof data.firstName === "string" ? data.firstName : "";
    const lastName = typeof data.lastName === "string" ? data.lastName : "";
    if (!firstName && !lastName) continue;

    hits.push({
      registrationId: doc.id,
      firstName,
      lastName,
      displayName: formatPersonDisplayName(firstName, lastName) || doc.id,
      birthDate: typeof data.birthDate === "string" ? data.birthDate : "",
      phone:
        typeof data.adherentPhonePrimary === "string"
          ? data.adherentPhonePrimary
          : "",
      email: typeof data.adherentEmail === "string" ? data.adherentEmail : "",
      alreadyEnrolled: enrolledRegistrationIds.has(doc.id),
      missingCivilite: [],
    });
  }
  return hits;
}
