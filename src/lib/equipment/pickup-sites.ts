import type { Firestore } from "firebase-admin/firestore";
import { COLLECTION } from "@/lib/club-registration/list-registrations";
import { getActiveRegistrationConfig } from "@/lib/club-registration-config/store";
import {
  listEquipmentPickupSitesFromConfig,
} from "./pickup-site-catalog";
import type { EquipmentPickupSite } from "./types";

export {
  findEquipmentPickupSite,
  listEquipmentPickupSitesFromConfig,
  suggestEquipmentPickupSiteId,
} from "./pickup-site-catalog";

export async function listEquipmentPickupSites(): Promise<EquipmentPickupSite[]> {
  return listEquipmentPickupSitesFromConfig(await getActiveRegistrationConfig());
}

export async function readRegistrationMainSectionId(
  db: Firestore,
  registrationId: string
): Promise<string | null> {
  const snap = await db.collection(COLLECTION).doc(registrationId).get();
  if (!snap.exists) return null;
  const value = snap.data()?.mainSectionId;
  return typeof value === "string" && value.trim() ? value.trim() : null;
}
