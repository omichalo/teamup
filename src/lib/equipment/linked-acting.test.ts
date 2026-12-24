import {
  needsLinkedBeneficiaryChoice,
  resolveLinkedActingBeneficiary,
  shouldShowLinkedBeneficiaryPicker,
} from "./linked-acting";
import type { EquipmentBeneficiary } from "./resolve-beneficiary";

const selfDossier: EquipmentBeneficiary = {
  registrationId: "reg-self",
  uid: "uid-1",
  name: "Camille Dupont",
  email: "camille@example.test",
};

const childDossier: EquipmentBeneficiary = {
  registrationId: "reg-child",
  uid: "uid-1",
  name: "Lina Dupont",
  email: "lina@example.test",
};

describe("equipment linked acting beneficiary", () => {
  it("orders as the account when no dossier is linked", () => {
    expect(resolveLinkedActingBeneficiary([], null)).toBeNull();
    expect(shouldShowLinkedBeneficiaryPicker([])).toBe(false);
    expect(needsLinkedBeneficiaryChoice([], null)).toBe(false);
  });

  it("attaches the only linked dossier without a picker", () => {
    expect(resolveLinkedActingBeneficiary([selfDossier], null)).toEqual({
      registrationId: "reg-self",
      name: "Camille Dupont",
    });
    expect(shouldShowLinkedBeneficiaryPicker([selfDossier])).toBe(false);
  });

  it("asks to pick a dossier when several are linked", () => {
    const linked = [selfDossier, childDossier];
    expect(shouldShowLinkedBeneficiaryPicker(linked)).toBe(true);
    expect(resolveLinkedActingBeneficiary(linked, null)).toBeNull();
    expect(needsLinkedBeneficiaryChoice(linked, null)).toBe(true);
    expect(
      resolveLinkedActingBeneficiary(linked, {
        registrationId: "reg-child",
        name: "Ancien nom",
      })
    ).toEqual({
      registrationId: "reg-child",
      name: "Lina Dupont",
    });
    expect(
      needsLinkedBeneficiaryChoice(linked, {
        registrationId: "reg-child",
        name: "Lina Dupont",
      })
    ).toBe(false);
  });

  it("drops a stored dossier that is no longer linked", () => {
    expect(
      resolveLinkedActingBeneficiary([selfDossier, childDossier], {
        registrationId: "reg-other",
        name: "Autre",
      })
    ).toBeNull();
  });
});
