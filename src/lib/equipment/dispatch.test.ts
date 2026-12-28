import {
  allocateReceiptToOrders,
  buildDispatchSites,
  buildHandoffSites,
  splitSupplierLines,
} from "./dispatch";
import type { EquipmentOrder, EquipmentProduct } from "./types";

function order(partial: Partial<EquipmentOrder> & Pick<EquipmentOrder, "id">): EquipmentOrder {
  return {
    orderNumber: partial.orderNumber ?? partial.id,
    beneficiaryRegistrationId: null,
    beneficiaryUid: null,
    beneficiaryName: partial.beneficiaryName ?? "Alex",
    beneficiaryEmail: null,
    placedByUid: "u1",
    placedByRole: "player",
    placedByName: "Alex",
    lines: partial.lines ?? [],
    totalCents: 1000,
    status: partial.status ?? "submitted",
    paymentStatus: partial.paymentStatus ?? "unpaid",
    paymentMode: "pay_later",
    paymentMethod: null,
    invoiceNumber: null,
    invoiceIssuedAt: null,
    invoiceSnapshot: null,
    receiptNumber: null,
    receiptIssuedAt: null,
    paidAt: null,
    creditNoteNumber: null,
    creditNoteIssuedAt: null,
    stripeCheckoutSessionId: null,
    pickupSiteId: partial.pickupSiteId ?? "gym-a",
    pickupSiteLabel: partial.pickupSiteLabel ?? "Gymnase A",
    notes: "",
    createdAt: partial.createdAt ?? "2026-12-01T10:00:00.000Z",
    updatedAt: "2026-12-01T10:00:00.000Z",
    ...partial,
  };
}

const waitingLine = {
  id: "l1",
  productId: "gtt-45",
  variantId: "1-8__noir",
  name: "GTT 45",
  variantLabel: "1.8 · Noir",
  quantity: 2,
  unitPriceCents: 1000,
  reservedQty: 0,
  toOrderQty: 2,
  fulfilledFromStockQty: 0,
};

describe("equipment dispatch", () => {
  it("serves the oldest waiting order first", () => {
    const allocations = allocateReceiptToOrders(
      [
        order({
          id: "new",
          createdAt: "2026-12-03T10:00:00.000Z",
          lines: [{ ...waitingLine, id: "n1", toOrderQty: 1, quantity: 1 }],
        }),
        order({
          id: "old",
          createdAt: "2026-12-01T10:00:00.000Z",
          lines: [waitingLine],
        }),
      ],
      [{ productId: "gtt-45", variantId: "1-8__noir", quantity: 2 }]
    );
    expect(allocations).toEqual([
      {
        orderId: "old",
        lineId: "l1",
        productId: "gtt-45",
        variantId: "1-8__noir",
        quantity: 2,
      },
    ]);
  });

  it("groups the receipt by pickup site", () => {
    const orders = [
      order({
        id: "a",
        beneficiaryName: "Léa",
        pickupSiteId: "gym-b",
        pickupSiteLabel: "Gymnase B",
        lines: [waitingLine],
      }),
    ];
    const sites = buildDispatchSites(orders, [
      {
        orderId: "a",
        lineId: "l1",
        productId: "gtt-45",
        variantId: "1-8__noir",
        quantity: 2,
      },
    ]);
    expect(sites[0]?.siteLabel).toBe("Gymnase B");
    expect(sites[0]?.orders[0]?.beneficiaryName).toBe("Léa");
  });

  it("keeps incomplete orders on the coach sheet", () => {
    const sites = buildHandoffSites([
      order({
        id: "a",
        lines: [waitingLine],
      }),
    ]);
    expect(sites[0]?.orders[0]?.complete).toBe(false);
    expect(sites[0]?.orders[0]?.lines[0]?.missingQty).toBe(2);
  });

  it("marks reserved unpicked stock as not ready for handover", () => {
    const sites = buildHandoffSites([
      order({
        id: "unpicked",
        status: "ready",
        lines: [
          {
            ...waitingLine,
            quantity: 1,
            reservedQty: 1,
            toOrderQty: 0,
            fulfilledFromStockQty: 0,
          },
        ],
      }),
    ]);
    expect(sites[0]?.orders[0]?.complete).toBe(false);
    expect(sites[0]?.orders[0]?.lines[0]?.missingQty).toBe(0);
    expect(sites[0]?.orders[0]?.lines[0]?.unpickedQty).toBe(1);
  });

  it("keeps a mixed order incomplete while one line is still waiting", () => {
    const sites = buildHandoffSites([
      order({
        id: "mixed",
        lines: [
          {
            ...waitingLine,
            id: "stock",
            reservedQty: 1,
            toOrderQty: 0,
            quantity: 1,
          },
          waitingLine,
        ],
      }),
    ]);
    expect(sites[0]?.orders[0]?.complete).toBe(false);
  });

  it("separates RG Sport lines from the rest", () => {
    const products = [
      {
        id: "gtt-45",
        partner: {
          id: "rgsport",
          productRef: "1",
          sku: "REV1",
          url: null,
          publicPriceCents: null,
        },
      },
      { id: "club-only", partner: null },
    ] as EquipmentProduct[];
    const split = splitSupplierLines(
      [
        {
          productId: "gtt-45",
          variantId: "1-8__noir",
          name: "GTT 45",
          variantLabel: "1.8 · Noir",
          quantity: 1,
          partnerSku: null,
          receivedQty: null,
        },
        {
          productId: "club-only",
          variantId: "default",
          name: "Housse",
          variantLabel: "Standard",
          quantity: 1,
          partnerSku: null,
          receivedQty: null,
        },
      ],
      products,
      "rgsport"
    );
    expect(split.partnerLines).toHaveLength(1);
    expect(split.otherLines[0]?.productId).toBe("club-only");
  });
});
