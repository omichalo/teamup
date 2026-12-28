import { collectToOrderLines } from "./store-supplier";

describe("collectToOrderLines", () => {
  const orders = [
    {
      status: "submitted",
      lines: [
        {
          productId: "gtt-45",
          variantId: "1-8__noir",
          name: "GTT 45",
          variantLabel: "1.8 · Noir",
          toOrderQty: 3,
        },
      ],
    },
  ];

  it("keeps quantities still missing from club stock", () => {
    expect(collectToOrderLines(orders)).toEqual([
      {
        productId: "gtt-45",
        variantId: "1-8__noir",
        name: "GTT 45",
        variantLabel: "1.8 · Noir",
        quantity: 3,
        partnerSku: null,
        receivedQty: null,
      },
    ]);
  });

  it("subtracts open supplier lots and sellable stock", () => {
    expect(
      collectToOrderLines(orders, {
        openLots: [
          {
            status: "ordered",
            lines: [
              { productId: "gtt-45", variantId: "1-8__noir", quantity: 1 },
            ],
          },
        ],
        sellableBySku: { "gtt-45__1-8__noir": 1 },
      })
    ).toEqual([
      {
        productId: "gtt-45",
        variantId: "1-8__noir",
        name: "GTT 45",
        variantLabel: "1.8 · Noir",
        quantity: 1,
        partnerSku: null,
        receivedQty: null,
      },
    ]);
  });
});
