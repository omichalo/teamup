import type { DocumentData } from "firebase-admin/firestore";
import { registrationMatchesActiveSeason } from "@/lib/club-registration/resolve-registration-season-label";

export const EQUIPMENT_MEMBER_ORDER_STATUSES = ["paid", "approved"] as const;

export const EQUIPMENT_CHECKOUT_MEMBERS_ONLY =
  "La commande matériel est réservée aux adhérents de la saison en cours.";

export function isEquipmentMemberOrderStatus(
  status: unknown
): status is (typeof EQUIPMENT_MEMBER_ORDER_STATUSES)[number] {
  return status === "paid" || status === "approved";
}

/** Adhérent autorisé à finaliser : saison active et dossier payé ou validé. */
export function isEquipmentMemberEligible(
  data: DocumentData,
  activeSeasonLabel: string
): boolean {
  return (
    isEquipmentMemberOrderStatus(data.status) &&
    registrationMatchesActiveSeason(data, activeSeasonLabel)
  );
}
