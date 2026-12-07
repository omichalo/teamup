import { amountTtcCentsInWords, sumLineTotals } from "./amounts";

describe("expense amounts", () => {
  it("sums line totals", () => {
    expect(
      sumLineTotals([
        { amountHtCents: 1000, vatCents: 200, amountTtcCents: 1200 },
        { amountHtCents: 500, vatCents: 0, amountTtcCents: 500 },
      ])
    ).toEqual({
      totalHtCents: 1500,
      totalVatCents: 200,
      totalTtcCents: 1700,
    });
  });

  it("converts euros to French words", () => {
    expect(amountTtcCentsInWords(100)).toContain("euro");
    expect(amountTtcCentsInWords(1250)).toContain("centimes");
  });

  it("says quatre-vingt-dix for 90 centimes (not quatre-vingts)", () => {
    expect(amountTtcCentsInWords(3290)).toBe(
      "trente-deux euros et quatre-vingt-dix centimes"
    );
    expect(amountTtcCentsInWords(90)).toBe("zéro euro et quatre-vingt-dix centimes");
    expect(amountTtcCentsInWords(8000)).toBe("quatre-vingts euros");
  });
});
