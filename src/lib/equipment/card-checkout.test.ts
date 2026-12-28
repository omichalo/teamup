import {
  canStartEquipmentCardCheckout,
  isStaffOrderForMember,
  staffPlacedOrderForMember,
} from "./card-checkout";

const memberOrder = {
  beneficiaryRegistrationId: "reg_1",
  beneficiaryUid: "player_1",
  placedByUid: "coach_1",
  placedByRole: "coach",
};

describe("equipment card checkout", () => {
  it("treats staff ordering for a member as a distinct journey", () => {
    expect(
      isStaffOrderForMember({ role: "coach", registrationId: "reg_1" })
    ).toBe(true);
    expect(isStaffOrderForMember({ role: "coach", registrationId: null })).toBe(
      false
    );
    expect(
      isStaffOrderForMember({ role: "player", registrationId: "reg_child" })
    ).toBe(false);
    expect(
      isStaffOrderForMember({
        role: "coach",
        registrationId: "reg_coach",
        actorUid: "coach_1",
        beneficiaryUid: "coach_1",
      })
    ).toBe(false);
    expect(staffPlacedOrderForMember(memberOrder)).toBe(true);
    expect(
      staffPlacedOrderForMember({
        beneficiaryRegistrationId: "reg_coach",
        beneficiaryUid: "coach_1",
        placedByUid: "coach_1",
        placedByRole: "coach",
      })
    ).toBe(false);
  });

  it("lets the member, the self-orderer and the parent start card checkout", () => {
    expect(
      canStartEquipmentCardCheckout({
        role: "player",
        uid: "player_1",
        order: memberOrder,
      })
    ).toBe(true);
    expect(
      canStartEquipmentCardCheckout({
        role: "admin",
        uid: "admin_1",
        order: {
          beneficiaryRegistrationId: null,
          beneficiaryUid: "admin_1",
          placedByUid: "admin_1",
          placedByRole: "admin",
        },
      })
    ).toBe(true);
    expect(
      canStartEquipmentCardCheckout({
        role: "coach",
        uid: "coach_1",
        order: {
          beneficiaryRegistrationId: "reg_coach",
          beneficiaryUid: "coach_1",
          placedByUid: "coach_1",
          placedByRole: "coach",
        },
      })
    ).toBe(true);
    expect(
      canStartEquipmentCardCheckout({
        role: "player",
        uid: "parent_1",
        order: {
          beneficiaryRegistrationId: "reg_child",
          beneficiaryUid: "child_1",
          placedByUid: "parent_1",
          placedByRole: "player",
        },
      })
    ).toBe(true);
  });

  it("blocks staff from starting card checkout on a member order", () => {
    expect(
      canStartEquipmentCardCheckout({
        role: "coach",
        uid: "coach_1",
        order: memberOrder,
      })
    ).toBe(false);
    expect(
      canStartEquipmentCardCheckout({
        role: "treasurer",
        uid: "treasurer_1",
        order: memberOrder,
      })
    ).toBe(false);
  });
});
