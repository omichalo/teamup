import {
  EQUIPMENT_ORDER_INCOMPLETE_MESSAGE,
  EQUIPMENT_ORDER_UNPICKED_MESSAGE,
  canServeEquipmentWaitingFromStock,
  canTakeEquipmentOrderFromStock,
  equipmentHandoverBlock,
  equipmentStatusAfterFulfillment,
  isEquipmentOrderComplete,
  isEquipmentOrderPrepared,
} from "./order-complete";

const reservedUnpicked = {
  toOrderQty: 0,
  reservedQty: 1,
  fulfilledFromStockQty: 0,
  quantity: 1,
};
const picked = {
  toOrderQty: 0,
  reservedQty: 1,
  fulfilledFromStockQty: 1,
  quantity: 1,
};
const clubOffer = {
  toOrderQty: 0,
  reservedQty: 0,
  fulfilledFromStockQty: 0,
  quantity: 1,
};

describe("equipment order complete", () => {
  it("treats reserved stock and club offers as available", () => {
    expect(
      isEquipmentOrderComplete([
        { toOrderQty: 0 },
        { toOrderQty: 0 },
      ])
    ).toBe(true);
  });

  it("keeps a mixed order incomplete while a line is still to order", () => {
    expect(
      isEquipmentOrderComplete([
        { toOrderQty: 0 },
        { toOrderQty: 2 },
      ])
    ).toBe(false);
  });

  it("blocks ready and delivered until every line is available", () => {
    const mixed = [picked, { ...reservedUnpicked, toOrderQty: 1, reservedQty: 0 }];
    expect(equipmentHandoverBlock({ status: "ready", lines: mixed })).toBe(
      EQUIPMENT_ORDER_INCOMPLETE_MESSAGE
    );
    expect(equipmentHandoverBlock({ status: "delivered", lines: mixed })).toBe(
      EQUIPMENT_ORDER_INCOMPLETE_MESSAGE
    );
    expect(equipmentHandoverBlock({ status: "preparing", lines: mixed })).toBe(
      null
    );
    expect(
      equipmentHandoverBlock({
        status: "ready",
        lines: [picked],
      })
    ).toBe(null);
    expect(
      equipmentHandoverBlock({
        status: "ready",
        lines: [clubOffer],
      })
    ).toBe(null);
  });

  it("blocks ready until reserved stock is picked", () => {
    expect(isEquipmentOrderPrepared([reservedUnpicked])).toBe(false);
    expect(isEquipmentOrderPrepared([picked])).toBe(true);
    expect(
      equipmentHandoverBlock({
        status: "ready",
        lines: [reservedUnpicked],
      })
    ).toBe(EQUIPMENT_ORDER_UNPICKED_MESSAGE);
    expect(
      equipmentHandoverBlock({
        status: "delivered",
        lines: [reservedUnpicked],
      })
    ).toBe(EQUIPMENT_ORDER_UNPICKED_MESSAGE);
  });

  it("offers waiting stock only when a missing SKU is sellable", () => {
    const waiting = [
      {
        productId: "gtt-45",
        variantId: "1-8__noir",
        toOrderQty: 1,
      },
    ];
    expect(canServeEquipmentWaitingFromStock(waiting, {})).toBe(false);
    expect(
      canServeEquipmentWaitingFromStock(waiting, { "gtt-45__1-8__noir": 2 })
    ).toBe(true);
  });

  it("hides take-from-stock once reserved quantities are already picked", () => {
    expect(
      canTakeEquipmentOrderFromStock([
        { reservedQty: 2, fulfilledFromStockQty: 2 },
      ])
    ).toBe(false);
    expect(
      canTakeEquipmentOrderFromStock([
        { reservedQty: 2, fulfilledFromStockQty: 1 },
      ])
    ).toBe(true);
  });

  it("moves a fully served order to ready", () => {
    expect(
      equipmentStatusAfterFulfillment({
        status: "preparing",
        lines: [
          {
            toOrderQty: 0,
            reservedQty: 1,
            fulfilledFromStockQty: 1,
            quantity: 1,
          },
        ],
      })
    ).toBe("ready");
  });
});
