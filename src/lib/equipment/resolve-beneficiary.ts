import type { Firestore } from "firebase-admin/firestore";
import { COLLECTION } from "@/lib/club-registration/list-registrations";
import { effectiveLinkedAccountUids } from "@/lib/club-registration/effective-linked-accounts";
import { getActiveRegistrationConfig } from "@/lib/club-registration-config/store";
import { formatPersonDisplayName } from "@/lib/shared/person-name-format";
import { canOrderEquipmentForMember } from "./access";
import {
  EQUIPMENT_CHECKOUT_MEMBERS_ONLY,
  isEquipmentMemberEligible,
} from "./eligibility";
import type { UserRole } from "@/lib/auth/roles";

export type EquipmentBeneficiary = {
  registrationId: string | null;
  uid: string | null;
  name: string;
  email: string | null;
};

function readRegistrationBeneficiary(
  registrationId: string,
  data: Record<string, unknown>,
  actorUid?: string
): EquipmentBeneficiary {
  const firstName = typeof data.firstName === "string" ? data.firstName : "";
  const lastName = typeof data.lastName === "string" ? data.lastName : "";
  const email =
    typeof data.adherentEmail === "string" && data.adherentEmail.includes("@")
      ? data.adherentEmail
      : null;
  const linked = effectiveLinkedAccountUids(data);
  const uid =
    actorUid && linked.includes(actorUid) ? actorUid : (linked[0] ?? null);
  return {
    registrationId,
    uid,
    name: formatPersonDisplayName(firstName, lastName) || registrationId,
    email,
  };
}

async function activeSeasonLabel(): Promise<string> {
  return (await getActiveRegistrationConfig()).meta.seasonLabel;
}

export async function listLinkedEquipmentBeneficiaries(
  db: Firestore,
  uid: string
): Promise<EquipmentBeneficiary[]> {
  const [linkedSnap, legacySnap] = await Promise.all([
    db
      .collection(COLLECTION)
      .where("linkedAccountUids", "array-contains", uid)
      .limit(20)
      .get(),
    db.collection(COLLECTION).where("submitterUid", "==", uid).limit(20).get(),
  ]);
  const byId = new Map<string, EquipmentBeneficiary>();
  for (const doc of linkedSnap.docs) {
    byId.set(
      doc.id,
      readRegistrationBeneficiary(
        doc.id,
        doc.data() as Record<string, unknown>,
        uid
      )
    );
  }
  for (const doc of legacySnap.docs) {
    if (byId.has(doc.id)) continue;
    const data = doc.data() as Record<string, unknown>;
    if (Array.isArray(data.linkedAccountUids)) continue;
    byId.set(doc.id, readRegistrationBeneficiary(doc.id, data, uid));
  }
  return [...byId.values()];
}

export async function listEligibleLinkedEquipmentBeneficiaries(
  db: Firestore,
  uid: string
): Promise<EquipmentBeneficiary[]> {
  const seasonLabel = await activeSeasonLabel();
  const linked = await listLinkedEquipmentBeneficiaries(db, uid);
  const eligible: EquipmentBeneficiary[] = [];
  for (const item of linked) {
    if (!item.registrationId) continue;
    const snap = await db.collection(COLLECTION).doc(item.registrationId).get();
    if (!snap.exists) continue;
    if (
      isEquipmentMemberEligible(
        snap.data() as Record<string, unknown>,
        seasonLabel
      )
    ) {
      eligible.push(item);
    }
  }
  return eligible;
}

export async function resolveEquipmentBeneficiary(params: {
  db: Firestore;
  actorUid: string;
  actorRole: UserRole;
  actorName: string;
  actorEmail: string | null;
  registrationId?: string | null;
}): Promise<EquipmentBeneficiary> {
  const registrationId = params.registrationId?.trim() || null;
  const seasonLabel = await activeSeasonLabel();

  if (registrationId) {
    const snap = await params.db.collection(COLLECTION).doc(registrationId).get();
    if (!snap.exists) {
      throw new Error("Dossier adhérent introuvable");
    }
    const data = snap.data() as Record<string, unknown>;
    const linked = effectiveLinkedAccountUids(data);
    const staff = canOrderEquipmentForMember(params.actorRole);
    if (!staff && !linked.includes(params.actorUid)) {
      throw new Error("Vous ne pouvez pas commander pour cet adhérent");
    }
    if (!isEquipmentMemberEligible(data, seasonLabel)) {
      throw new Error(EQUIPMENT_CHECKOUT_MEMBERS_ONLY);
    }
    return readRegistrationBeneficiary(registrationId, data, params.actorUid);
  }

  const eligible = (
    await listEligibleLinkedEquipmentBeneficiaries(params.db, params.actorUid)
  ).filter((item) => item.registrationId);
  if (eligible.length === 1 && eligible[0]) {
    return eligible[0];
  }
  if (eligible.length > 1) {
    throw new Error("Choisissez l’adhérent concerné par la commande.");
  }
  throw new Error(EQUIPMENT_CHECKOUT_MEMBERS_ONLY);
}
