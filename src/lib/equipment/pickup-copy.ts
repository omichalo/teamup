import type { EquipmentOrder } from "./types";

export function equipmentPickupPlaceLabel(order: EquipmentOrder): string | null {
  const label = order.pickupSiteLabel?.trim();
  return label || null;
}

export function equipmentPickupSentence(
  order: EquipmentOrder,
  ready: boolean
): string {
  const place = equipmentPickupPlaceLabel(order);
  if (place) {
    return ready
      ? `Votre commande est prête. Retrait à ${place}.`
      : `Retrait à ${place} dès qu’elle est prête.`;
  }
  return ready
    ? "Votre commande est prête. Retrait auprès de votre entraîneur."
    : "Retrait auprès de votre entraîneur dès qu’elle est prête.";
}
