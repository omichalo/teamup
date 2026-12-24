import {
  attendanceHandoverRegistrationIds,
  handoversForRegistration,
  isAttendanceReadyOrder,
} from "./attendance-handover";

describe("equipment attendance handover", () => {
  it("keeps only ready complete orders for the session gym", () => {
    expect(
      isAttendanceReadyOrder(
        {
          status: "ready",
          pickupSiteId: "guyancourt",
          lines: [
            {
              toOrderQty: 0,
              reservedQty: 1,
              fulfilledFromStockQty: 1,
              quantity: 1,
            },
          ],
        },
        "guyancourt"
      )
    ).toBe(true);
    expect(
      isAttendanceReadyOrder(
        {
          status: "ready",
          pickupSiteId: "guyancourt",
          lines: [
            {
              toOrderQty: 0,
              reservedQty: 1,
              fulfilledFromStockQty: 0,
              quantity: 1,
            },
          ],
        },
        "guyancourt"
      )
    ).toBe(false);
    expect(
      isAttendanceReadyOrder(
        {
          status: "ready",
          pickupSiteId: "trappes",
          lines: [
            {
              toOrderQty: 0,
              reservedQty: 1,
              fulfilledFromStockQty: 1,
              quantity: 1,
            },
          ],
        },
        "guyancourt"
      )
    ).toBe(false);
    expect(
      isAttendanceReadyOrder(
        {
          status: "preparing",
          pickupSiteId: "guyancourt",
          lines: [
            {
              toOrderQty: 0,
              reservedQty: 1,
              fulfilledFromStockQty: 1,
              quantity: 1,
            },
          ],
        },
        "guyancourt"
      )
    ).toBe(false);
  });

  it("matches a self-order without registration to the named linked file", () => {
    expect(
      attendanceHandoverRegistrationIds({
        beneficiaryRegistrationId: null,
        beneficiaryUid: "uid-1",
        beneficiaryName: "Camille Dupont",
        linkedByUid: {
          "uid-1": [
            { registrationId: "reg-child", name: "Lina Dupont" },
            { registrationId: "reg-self", name: "Camille Dupont" },
          ],
        },
      })
    ).toEqual(["reg-self"]);
  });

  it("finds handovers for a roster registration", () => {
    expect(
      handoversForRegistration(
        [
          {
            orderId: "o1",
            orderNumber: "EQ-1",
            registrationIds: ["reg-self"],
            summary: "1 × Housse Basic",
            unpaid: true,
          },
        ],
        "reg-self"
      )
    ).toHaveLength(1);
  });
});
