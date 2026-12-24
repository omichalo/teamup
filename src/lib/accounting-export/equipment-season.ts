/** Années civiles couvertes par un libellé de saison `2026-2027`. */
export function seasonCalendarYears(seasonLabel: string | null): number[] | null {
  if (!seasonLabel?.trim()) return null;
  const match = seasonLabel.trim().match(/(\d{4})\D+(\d{4})/);
  if (!match) return null;
  const start = Number(match[1]);
  const end = Number(match[2]);
  if (!Number.isFinite(start) || !Number.isFinite(end)) return null;
  const from = Math.min(start, end);
  const to = Math.max(start, end);
  const years: number[] = [];
  for (let year = from; year <= to; year += 1) {
    years.push(year);
  }
  return years;
}

export function isoDateInSeasonYears(
  iso: string,
  years: number[] | null
): boolean {
  if (!years) return true;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return false;
  const year = Number(
    new Intl.DateTimeFormat("en-GB", {
      timeZone: "Europe/Paris",
      year: "numeric",
    }).format(date)
  );
  return years.includes(year);
}
