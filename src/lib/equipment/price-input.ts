export function eurosFromCents(priceCents: number | null): string {
  if (priceCents == null) return "";
  return (priceCents / 100).toFixed(2).replace(".", ",");
}

export function centsFromEuros(value: string): number | null {
  const trimmed = value.trim();
  if (!trimmed) return null;
  const euros = Number(trimmed.replace(",", "."));
  if (!Number.isFinite(euros) || euros < 0) return null;
  return Math.round(euros * 100);
}
