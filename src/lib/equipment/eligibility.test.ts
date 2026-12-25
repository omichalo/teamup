import { isEquipmentMemberEligible } from "./eligibility";

describe("equipment member eligibility", () => {
  it("accepte un dossier payé ou validé de la saison active", () => {
    expect(
      isEquipmentMemberEligible(
        { status: "paid", seasonLabel: "2026-2027" },
        "2026-2027"
      )
    ).toBe(true);
    expect(
      isEquipmentMemberEligible(
        { status: "approved", seasonLabel: "2026-2027" },
        "2026-2027"
      )
    ).toBe(true);
  });

  it("refuse un dossier incomplet ou d’une autre saison", () => {
    expect(
      isEquipmentMemberEligible(
        { status: "pending", seasonLabel: "2026-2027" },
        "2026-2027"
      )
    ).toBe(false);
    expect(
      isEquipmentMemberEligible(
        { status: "paid", seasonLabel: "2025-2026" },
        "2026-2027"
      )
    ).toBe(false);
  });

  it("traite un dossier payé sans saison comme la saison active", () => {
    expect(isEquipmentMemberEligible({ status: "paid" }, "2026-2027")).toBe(
      true
    );
  });
});
