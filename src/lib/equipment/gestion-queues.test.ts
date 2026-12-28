import {
  countEquipmentPreparationOrders,
  countEquipmentReadyOrders,
  countEquipmentSupplierQueue,
  countEquipmentUnpaidOrders,
  isEquipmentHandoffOrder,
  isEquipmentPreparationOrder,
  matchesEquipmentOrderQuery,
  matchesEquipmentPreparationFilter,
} from "./gestion-queues";

const completeLine = {
  toOrderQty: 0,
  reservedQty: 1,
  fulfilledFromStockQty: 1,
  quantity: 1,
};
const unpickedLine = {
  toOrderQty: 0,
  reservedQty: 1,
  fulfilledFromStockQty: 0,
  quantity: 1,
};
const waitingLine = {
  toOrderQty: 1,
  reservedQty: 0,
  fulfilledFromStockQty: 0,
  quantity: 1,
};

describe("isEquipmentPreparationOrder", () => {
  it("garde les commandes encore à traiter, y compris sans site", () => {
    expect(
      isEquipmentPreparationOrder({ status: "submitted", pickupSiteId: "voisins" })
    ).toBe(true);
    expect(
      isEquipmentPreparationOrder({ status: "ready", pickupSiteId: null })
    ).toBe(true);
  });

  it("sort les commandes À retirer déjà affectées à un gymnase", () => {
    expect(
      isEquipmentPreparationOrder({
        status: "ready",
        pickupSiteId: "voisins",
        lines: [completeLine],
      })
    ).toBe(false);
    expect(
      isEquipmentPreparationOrder({
        status: "ready",
        pickupSiteId: "voisins",
        lines: [unpickedLine],
      })
    ).toBe(true);
    expect(
      isEquipmentPreparationOrder({
        status: "delivered",
        pickupSiteId: "voisins",
      })
    ).toBe(false);
  });
});

describe("filters and counts", () => {
  const orders = [
    {
      status: "submitted" as const,
      pickupSiteId: "voisins",
      paymentStatus: "unpaid" as const,
      beneficiaryName: "Hugo BERNARD",
      orderNumber: "EQ-1",
      lines: [waitingLine],
    },
    {
      status: "ready" as const,
      pickupSiteId: "voisins",
      paymentStatus: "paid" as const,
      beneficiaryName: "Léa MARTIN",
      orderNumber: "EQ-2",
      lines: [completeLine],
    },
    {
      status: "ready" as const,
      pickupSiteId: null,
      paymentStatus: "paid" as const,
      beneficiaryName: "Camille Dupont",
      orderNumber: "EQ-3",
      lines: [completeLine],
    },
  ];

  it("filtre la préparation par statut, site et recherche", () => {
    expect(matchesEquipmentPreparationFilter(orders[0]!, "submitted")).toBe(true);
    expect(matchesEquipmentPreparationFilter(orders[2]!, "missing-site")).toBe(
      true
    );
    expect(matchesEquipmentOrderQuery(orders[1]!, "léa")).toBe(true);
    expect(matchesEquipmentOrderQuery(orders[1]!, "EQ-2")).toBe(true);
    expect(matchesEquipmentOrderQuery(orders[1]!, "hugo")).toBe(false);
  });

  it("compte les files du circuit", () => {
    expect(countEquipmentPreparationOrders(orders)).toBe(2);
    expect(
      isEquipmentHandoffOrder({
        status: "ready",
        pickupSiteId: "voisins",
        lines: [completeLine],
      })
    ).toBe(true);
    expect(
      isEquipmentHandoffOrder({
        status: "ready",
        pickupSiteId: "voisins",
        lines: [unpickedLine],
      })
    ).toBe(false);
    expect(
      isEquipmentHandoffOrder({
        status: "ready",
        pickupSiteId: null,
        complete: true,
      })
    ).toBe(false);
    expect(countEquipmentReadyOrders(orders)).toBe(1);
    expect(countEquipmentUnpaidOrders(orders)).toBe(1);
    expect(
      countEquipmentSupplierQueue({
        toOrderCount: 1,
        otherToOrderCount: 2,
        openLotCount: 1,
      })
    ).toBe(4);
  });
});
