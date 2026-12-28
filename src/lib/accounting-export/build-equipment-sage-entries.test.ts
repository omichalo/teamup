import type { EquipmentOrder } from "@/lib/equipment/types";
import { SAGE_ACCOUNTS, SAGE_JOURNALS } from "./chart";
import { buildSageExportForEquipmentOrder } from "./build-equipment-sage-entries";
import { seasonCalendarYears } from "./equipment-season";
import { summarizeSageLines } from "./serialize";

function order(patch: Partial<EquipmentOrder> = {}): EquipmentOrder {
  return {
    id: "ord-mat",
    orderNumber: "EQ-20261223-80VL",
    beneficiaryRegistrationId: "reg-alice",
    beneficiaryUid: "uid",
    beneficiaryName: "Alice Martin",
    beneficiaryEmail: "alice@example.com",
    placedByUid: "uid",
    placedByRole: "player",
    placedByName: "Alice Martin",
    lines: [
      {
        id: "l1",
        productId: "gtt45",
        variantId: "default",
        name: "GTT 45",
        variantLabel: "Noir",
        quantity: 2,
        unitPriceCents: 3036,
        reservedQty: 2,
        toOrderQty: 0,
        fulfilledFromStockQty: 0,
      },
    ],
    totalCents: 6072,
    status: "ready",
    paymentStatus: "paid",
    paymentMode: "pay_later",
    paymentMethod: "card",
    invoiceNumber: "2026-MAT0277",
    invoiceIssuedAt: "2026-12-23T09:31:51.196Z",
    invoiceSnapshot: {
      invoiceNumber: "2026-MAT0277",
      issuedAt: "2026-12-23T09:31:51.196Z",
      orderNumber: "EQ-20261223-80VL",
      beneficiaryName: "Alice Martin",
      pickupSiteLabel: "Villepreux",
      lines: [
        {
          name: "GTT 45",
          variantLabel: "Noir",
          quantity: 2,
          unitPriceCents: 3036,
        },
      ],
      totalCents: 6072,
    },
    receiptNumber: "2026-RMT0001",
    receiptIssuedAt: "2026-12-23T10:00:15.240Z",
    paidAt: "2026-12-23T10:00:15.240Z",
    creditNoteNumber: null,
    creditNoteIssuedAt: null,
    stripeCheckoutSessionId: null,
    pickupSiteId: "villepreux",
    pickupSiteLabel: "Villepreux",
    notes: "",
    createdAt: "2026-12-23T09:29:16.171Z",
    updatedAt: "2026-12-23T10:00:15.240Z",
    ...patch,
  };
}

const registration = {
  id: "reg-alice",
  data: {
    firstName: "Alice",
    lastName: "Martin",
    seasonLabel: "2026-2027",
    ffttLicense: "078101965",
    sageAuxiliaryCode: "A000042",
    adherentEmail: "alice@example.com",
  },
};

describe("export Sage matériel", () => {
  it("couvre les années civiles de la saison", () => {
    expect(seasonCalendarYears("2026-2027")).toEqual([2026, 2027]);
  });

  it("passe la facture MAT au 707 et le reçu carte au compte Stripe", () => {
    const result = buildSageExportForEquipmentOrder({
      order: order(),
      registration,
      seasonLabel: "2026-2027",
    });
    expect(result.thirdParty?.code).toBe("A000042");
    const invoice = result.lines.filter((line) => line.piece === "2026MAT0277");
    expect(invoice.find((line) => line.account === SAGE_ACCOUNTS.client)).toMatchObject({
      journal: SAGE_JOURNALS.sales,
      auxiliary: "A000042",
      debitCents: 6072,
    });
    expect(
      invoice.find((line) => line.account === SAGE_ACCOUNTS.merchandise)?.creditCents
    ).toBe(6072);
    const receipt = result.lines.filter((line) => line.piece === "2026RMT0001");
    expect(
      receipt.find((line) => line.account === SAGE_ACCOUNTS.stripeClearing)?.debitCents
    ).toBe(6072);
    expect(summarizeSageLines(result.lines).balanced).toBe(true);
  });

  it("contrepasse l’avoir matériel au 707", () => {
    const result = buildSageExportForEquipmentOrder({
      order: order({
        status: "cancelled",
        paymentStatus: "cancelled",
        paymentMethod: null,
        receiptNumber: null,
        receiptIssuedAt: null,
        paidAt: null,
        creditNoteNumber: "2026-AVM0001",
        creditNoteIssuedAt: "2026-12-23T10:02:14.921Z",
      }),
      registration,
      seasonLabel: "2026-2027",
    });
    const credit = result.lines.filter((line) => line.piece === "2026AVM0001");
    expect(credit.find((line) => line.account === SAGE_ACCOUNTS.client)?.creditCents).toBe(
      6072
    );
    expect(
      credit.find((line) => line.account === SAGE_ACCOUNTS.merchandise)?.debitCents
    ).toBe(6072);
  });

  it("exclut une pièce hors années de saison", () => {
    const result = buildSageExportForEquipmentOrder({
      order: order(),
      registration,
      seasonLabel: "2024-2025",
    });
    expect(result.lines).toHaveLength(0);
  });

  it("signale une vente payée sans facture ni reçu", () => {
    const result = buildSageExportForEquipmentOrder({
      order: order({
        invoiceNumber: null,
        invoiceIssuedAt: null,
        invoiceSnapshot: null,
        receiptNumber: null,
        receiptIssuedAt: null,
        paidAt: null,
      }),
      registration,
      seasonLabel: "2026-2027",
    });
    expect(result.lines).toHaveLength(0);
    expect(result.anomalies.map((anomaly) => anomaly.code)).toEqual([
      "piece_manquante",
      "piece_manquante",
    ]);
  });
});
