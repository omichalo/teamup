import type { Firestore } from "firebase-admin/firestore";
import { COLLECTION as REGISTRATIONS_COLLECTION } from "@/lib/club-registration/list-registrations";
import { isRejectedRegistration } from "@/lib/attendance/alerts";
import { formatPersonDisplayName } from "@/lib/shared/person-name-format";
import { missingCiviliteKeys } from "./civilite";
import {
  CAMP_MEMBER_SEARCH_LIMIT,
  CAMP_MEMBER_SEARCH_SCAN_LIMIT,
} from "./constants";
import { listEnrollmentsForStage } from "./store";
import type { CampMemberSearchHit } from "./types";

function normalizeSearchText(value: string): string {
  return value
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .trim();
}

function registrationMatchesQuery(
  firstName: string,
  lastName: string,
  query: string
): boolean {
  const needle = normalizeSearchText(query);
  if (needle.length < 2) return false;
  const haystack = normalizeSearchText(`${firstName} ${lastName}`);
  const tokens = needle.split(/\s+/).filter(Boolean);
  return tokens.every((token) => haystack.includes(token));
}

export async function searchMembersForCamp(
  db: Firestore,
  stageId: string,
  query: string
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
    if (!registrationMatchesQuery(firstName, lastName, query)) continue;

    const birthDate = typeof data.birthDate === "string" ? data.birthDate : "";
    const phone =
      typeof data.adherentPhonePrimary === "string" ? data.adherentPhonePrimary : "";
    const email = typeof data.adherentEmail === "string" ? data.adherentEmail : "";

    hits.push({
      registrationId: doc.id,
      firstName,
      lastName,
      displayName: formatPersonDisplayName(firstName, lastName) || doc.id,
      birthDate,
      phone,
      email,
      alreadyEnrolled: enrolledRegistrationIds.has(doc.id),
      missingCivilite: missingCiviliteKeys({
        firstName,
        lastName,
        birthDate,
        phone,
        email,
      }),
    });
    if (hits.length >= CAMP_MEMBER_SEARCH_LIMIT) break;
  }
  return hits;
}
