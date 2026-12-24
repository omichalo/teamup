import type { Firestore } from "firebase-admin/firestore";
import { COLLECTION } from "@/lib/club-registration/list-registrations";
import { effectiveLinkedAccountUids } from "@/lib/club-registration/effective-linked-accounts";
import { formatPersonDisplayName } from "@/lib/shared/person-name-format";
import { canOrderEquipmentForMember } from "./access";
import type { UserRole } from "@/lib/auth/roles";

export type EquipmentBeneficiary = {
  registrationId: string | null;
  uid: string | null;
  name: string;
  email: string | null;
};

function readRegistrationBeneficiary(
  registrationId: string,
  data: Record<string, unknown>
): EquipmentBeneficiary {
  const firstName = typeof data.firstName === "string" ? data.firstName : "";
  const lastName = typeof data.lastName === "string" ? data.lastName : "";
  const email =
    typeof data.adherentEmail === "string" && data.adherentEmail.includes("@")
      ? data.adherentEmail
      : null;
  const linked = effectiveLinkedAccountUids(data);
  return {
    registrationId,
    uid: linked[0] ?? null,
    name: formatPersonDisplayName(firstName, lastName) || registrationId,
    email,
  };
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
      readRegistrationBeneficiary(doc.id, doc.data() as Record<string, unknown>)
    );
  }
  for (const doc of legacySnap.docs) {
    if (byId.has(doc.id)) continue;
    const data = doc.data() as Record<string, unknown>;
    if (Array.isArray(data.linkedAccountUids)) continue;
    byId.set(doc.id, readRegistrationBeneficiary(doc.id, data));
  }
  return [...byId.values()];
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
    return readRegistrationBeneficiary(registrationId, data);
  }

  if (!canOrderEquipmentForMember(params.actorRole)) {
    const linked = (
      await listLinkedEquipmentBeneficiaries(params.db, params.actorUid)
    ).filter((item) => item.registrationId);
    if (linked.length === 1 && linked[0]) {
      return linked[0];
    }
    if (linked.length > 1) {
      throw new Error("Choisissez l’adhérent concerné par la commande.");
    }
  }

  return {
    registrationId: null,
    uid: params.actorUid,
    name: params.actorName,
    email: params.actorEmail,
  };
}
