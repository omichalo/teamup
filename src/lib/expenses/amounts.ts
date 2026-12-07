const ONES = [
  "zéro",
  "un",
  "deux",
  "trois",
  "quatre",
  "cinq",
  "six",
  "sept",
  "huit",
  "neuf",
  "dix",
  "onze",
  "douze",
  "treize",
  "quatorze",
  "quinze",
  "seize",
  "dix-sept",
  "dix-huit",
  "dix-neuf",
];

const TENS = [
  "",
  "",
  "vingt",
  "trente",
  "quarante",
  "cinquante",
  "soixante",
  "soixante",
  "quatre-vingt",
  "quatre-vingt",
];

function underHundred(n: number): string {
  if (n < 20) {
    return ONES[n] ?? String(n);
  }
  const ten = Math.floor(n / 10);
  const unit = n % 10;
  if (ten === 7 || ten === 9) {
    const base = ten === 7 ? 60 : 80;
    const rest = n - base;
    if (ten === 9 && unit === 0) {
      return "quatre-vingt-dix";
    }
    return `${TENS[ten]}-${underHundred(rest)}`;
  }
  if (unit === 0) {
    return ten === 8 ? "quatre-vingts" : TENS[ten];
  }
  if (unit === 1 && ten !== 8) {
    return `${TENS[ten]}-et-un`;
  }
  return `${TENS[ten]}-${ONES[unit]}`;
}

function underThousand(n: number): string {
  if (n < 100) {
    return underHundred(n);
  }
  const hundred = Math.floor(n / 100);
  const rest = n % 100;
  const hundredLabel =
    hundred === 1 ? "cent" : `${ONES[hundred]} cent${rest === 0 && hundred > 1 ? "s" : ""}`;
  if (rest === 0) {
    return hundredLabel;
  }
  return `${hundred === 1 ? "cent" : `${ONES[hundred]} cent`} ${underHundred(rest)}`;
}

/** Montant TTC en lettres (euros), pour la mention de remboursement. */
export function amountTtcCentsInWords(cents: number): string {
  if (!Number.isFinite(cents) || cents < 0) {
    return "zéro euro";
  }
  const euros = Math.floor(cents / 100);
  const centimes = cents % 100;

  let euroPart: string;
  if (euros === 0) {
    euroPart = "zéro euro";
  } else if (euros === 1) {
    euroPart = "un euro";
  } else if (euros < 1000) {
    euroPart = `${underThousand(euros)} euros`;
  } else {
    const thousands = Math.floor(euros / 1000);
    const rest = euros % 1000;
    const thousandLabel =
      thousands === 1 ? "mille" : `${underThousand(thousands)} mille`;
    euroPart =
      rest === 0
        ? `${thousandLabel} euros`
        : `${thousandLabel} ${underThousand(rest)} euros`;
  }

  if (centimes === 0) {
    return euroPart;
  }
  const centimeLabel =
    centimes === 1 ? "un centime" : `${underHundred(centimes)} centimes`;
  return `${euroPart} et ${centimeLabel}`;
}

export function sumLineTotals(
  lines: ReadonlyArray<{
    amountHtCents: number;
    vatCents: number;
    amountTtcCents: number;
  }>
): { totalHtCents: number; totalVatCents: number; totalTtcCents: number } {
  return lines.reduce(
    (acc, line) => ({
      totalHtCents: acc.totalHtCents + line.amountHtCents,
      totalVatCents: acc.totalVatCents + line.vatCents,
      totalTtcCents: acc.totalTtcCents + line.amountTtcCents,
    }),
    { totalHtCents: 0, totalVatCents: 0, totalTtcCents: 0 }
  );
}
