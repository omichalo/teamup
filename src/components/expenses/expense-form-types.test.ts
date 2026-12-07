import { emptyExpenseLine, validateExpenseForm } from "./expense-form-types";

describe("validateExpenseForm", () => {
  const validBase = {
    submitterDisplayName: "Alice Martin",
    mission: "Tournoi jeunes",
    location: "Saint-Quentin-en-Yvelines",
    payoutMethodPreferred: "transfer" as const,
    payoutNote: "",
    lines: [
      {
        ...emptyExpenseLine(),
        category: "transport" as const,
        label: "Péage A13",
        amountTtcEuros: "12.50",
        attachmentIds: ["att-1"],
      },
    ],
  };

  it("rejects missing category", () => {
    expect(
      validateExpenseForm({
        ...validBase,
        lines: [{ ...validBase.lines[0], category: "" }],
      })
    ).toMatch(/catégorie/i);
  });

  it("rejects missing payout method", () => {
    expect(
      validateExpenseForm({
        ...validBase,
        payoutMethodPreferred: "",
      })
    ).toMatch(/remboursement/i);
  });

  it("rejects invalid TTC amount", () => {
    expect(
      validateExpenseForm({
        ...validBase,
        lines: [{ ...validBase.lines[0], amountTtcEuros: "0" }],
      })
    ).toMatch(/TTC/i);
  });

  it("requires attachment and attestation on submit", () => {
    expect(
      validateExpenseForm(
        {
          ...validBase,
          lines: [{ ...validBase.lines[0], attachmentIds: [] }],
        },
        { requireAttachments: true, requireAttestation: true, attested: true }
      )
    ).toMatch(/justificatif/i);

    expect(
      validateExpenseForm(validBase, {
        requireAttachments: true,
        requireAttestation: true,
        attested: false,
      })
    ).toMatch(/attestation/i);
  });

  it("accepts a complete draft", () => {
    expect(validateExpenseForm(validBase)).toBeNull();
  });
});
