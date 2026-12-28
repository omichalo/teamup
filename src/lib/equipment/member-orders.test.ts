import { equipmentOrderBelongsToRegistration } from "./member-orders";

describe("equipment member orders", () => {
  it("keeps orders attached to the registration, including cancelled ones", () => {
    expect(
      equipmentOrderBelongsToRegistration({
        order: {
          beneficiaryRegistrationId: "reg-1",
          beneficiaryUid: "uid-1",
          beneficiaryName: "Alex Martin",
        },
        registrationId: "reg-1",
        linkedByUid: {},
      })
    ).toBe(true);
    expect(
      equipmentOrderBelongsToRegistration({
        order: {
          beneficiaryRegistrationId: "reg-2",
          beneficiaryUid: "uid-1",
          beneficiaryName: "Alex Martin",
        },
        registrationId: "reg-1",
        linkedByUid: {},
      })
    ).toBe(false);
  });

  it("matches a self-order without registration to the named linked file", () => {
    expect(
      equipmentOrderBelongsToRegistration({
        order: {
          beneficiaryRegistrationId: null,
          beneficiaryUid: "uid-1",
          beneficiaryName: "Camille Dupont",
        },
        registrationId: "reg-self",
        linkedByUid: {
          "uid-1": [
            { registrationId: "reg-child", name: "Lina Dupont" },
            { registrationId: "reg-self", name: "Camille Dupont" },
          ],
        },
      })
    ).toBe(true);
    expect(
      equipmentOrderBelongsToRegistration({
        order: {
          beneficiaryRegistrationId: null,
          beneficiaryUid: "uid-1",
          beneficiaryName: "Camille Dupont",
        },
        registrationId: "reg-child",
        linkedByUid: {
          "uid-1": [
            { registrationId: "reg-child", name: "Lina Dupont" },
            { registrationId: "reg-self", name: "Camille Dupont" },
          ],
        },
      })
    ).toBe(false);
  });
});
