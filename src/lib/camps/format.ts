import { CAMP_TIMEZONE, YMD_RE } from "./constants";

export function isYmd(value: string): boolean {
  return YMD_RE.test(value);
}

export function formatMinutesAsTime(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

export function formatSessionTimeRange(startMinutes: number, endMinutes: number): string {
  return `${formatMinutesAsTime(startMinutes)} – ${formatMinutesAsTime(endMinutes)}`;
}

/** Affiche une date civile YYYY-MM-DD en JJ/MM/AAAA. */
export function formatCampDateLabel(ymd: string): string {
  if (!isYmd(ymd)) return ymd;
  const [y, mo, d] = ymd.split("-");
  return `${d}/${mo}/${y}`;
}

export function formatCampDateLong(ymd: string): string {
  if (!isYmd(ymd)) return ymd;
  const [y, mo, d] = ymd.split("-").map(Number);
  // Midi local pour éviter les décalages de fuseau sur le jour civil.
  const dt = new Date(y!, mo! - 1, d!, 12, 0, 0);
  return new Intl.DateTimeFormat("fr-FR", {
    timeZone: CAMP_TIMEZONE,
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(dt);
}

export function parseTimeToMinutes(value: string): number | null {
  const match = /^([01]?\d|2[0-3]):([0-5]\d)$/.exec(value.trim());
  if (!match) return null;
  return Number(match[1]) * 60 + Number(match[2]);
}
