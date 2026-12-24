import type { EquipmentActingBeneficiary } from "./acting-beneficiary";
import type { EquipmentBeneficiary } from "./resolve-beneficiary";

export type LinkedEquipmentBeneficiary = EquipmentBeneficiary & {
  registrationId: string;
};

export function linkedBeneficiariesWithRegistration(
  linked: EquipmentBeneficiary[]
): LinkedEquipmentBeneficiary[] {
  return linked.filter(
    (item): item is LinkedEquipmentBeneficiary => Boolean(item.registrationId)
  );
}

export function shouldShowLinkedBeneficiaryPicker(
  linked: EquipmentBeneficiary[]
): boolean {
  return linkedBeneficiariesWithRegistration(linked).length >= 2;
}

export function sameActingBeneficiary(
  left: EquipmentActingBeneficiary | null,
  right: EquipmentActingBeneficiary | null
): boolean {
  if (left === right) return true;
  if (!left || !right) return false;
  return (
    left.registrationId === right.registrationId && left.name === right.name
  );
}

export function resolveLinkedActingBeneficiary(
  linked: EquipmentBeneficiary[],
  stored: EquipmentActingBeneficiary | null
): EquipmentActingBeneficiary | null {
  const selectable = linkedBeneficiariesWithRegistration(linked);
  if (selectable.length === 0) return null;
  if (selectable.length === 1) {
    const only = selectable[0];
    return only
      ? { registrationId: only.registrationId, name: only.name }
      : null;
  }
  const storedId = stored?.registrationId;
  if (!storedId) return null;
  const match = selectable.find((item) => item.registrationId === storedId);
  return match
    ? { registrationId: match.registrationId, name: match.name }
    : null;
}

export function needsLinkedBeneficiaryChoice(
  linked: EquipmentBeneficiary[],
  acting: EquipmentActingBeneficiary | null
): boolean {
  return shouldShowLinkedBeneficiaryPicker(linked) && !acting?.registrationId;
}

export const EQUIPMENT_LINKED_CHOICE_COPY =
  "Choisissez l’adhérent concerné par la commande.";
