import { getFirestoreAdmin } from "@/lib/firebase-admin";
import { isProductionFirebaseProject } from "@/lib/firebase-admin-project";
import { parseEquipmentReleaseMode, type EquipmentReleaseMode } from "./release-mode";

/** Server-side flag. No cached value: a new request observes the current flag.
 * Missing document uses the explicit environment default; an invalid value or a
 * failed read closes the shop. Never falls back to open on a read failure.
 */
export async function getEquipmentReleaseMode(): Promise<EquipmentReleaseMode> {
  try {
    const snapshot = await getFirestoreAdmin()
      .collection("featureFlags").doc("equipmentShop").get();
    const requestedMode = parseEquipmentReleaseMode(
      snapshot.exists ? snapshot.data()?.mode : process.env.EQUIPMENT_SHOP_DEFAULT_MODE
    );
    if (requestedMode === "open" && isProductionFirebaseProject()) {
      return "preparation";
    }
    return requestedMode;
  } catch {
    console.error("[equipment] release flag unavailable; shop disabled");
    return "disabled";
  }
}
