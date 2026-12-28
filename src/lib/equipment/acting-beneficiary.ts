const BENEFICIARY_KEY = "teamup-equipment-beneficiary";
const EVENT = "teamup-equipment-cart";

export type EquipmentActingBeneficiary = {
  registrationId: string | null;
  name: string;
};

function beneficiaryStorageKey(uid: string): string {
  return `${BENEFICIARY_KEY}:${uid}`;
}

export function readActingBeneficiary(
  uid?: string | null
): EquipmentActingBeneficiary | null {
  if (typeof window === "undefined" || !uid) return null;
  try {
    const raw = window.sessionStorage.getItem(beneficiaryStorageKey(uid));
    return raw ? (JSON.parse(raw) as EquipmentActingBeneficiary) : null;
  } catch {
    return null;
  }
}

export function writeActingBeneficiary(
  uid: string | null | undefined,
  value: EquipmentActingBeneficiary | null
) {
  if (typeof window === "undefined" || !uid) return;
  if (value) {
    window.sessionStorage.setItem(
      beneficiaryStorageKey(uid),
      JSON.stringify(value)
    );
  } else {
    window.sessionStorage.removeItem(beneficiaryStorageKey(uid));
  }
  window.sessionStorage.removeItem(BENEFICIARY_KEY);
  window.dispatchEvent(new Event(EVENT));
}

export function clearActingBeneficiary(uid?: string | null) {
  writeActingBeneficiary(uid, null);
}
