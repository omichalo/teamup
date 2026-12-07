/**
 * Un displayName utilisable comme identité civile sur une note de frais
 * (pas un email ni la seule partie locale).
 */
export function isUsableCivilName(value: string | null | undefined): boolean {
  if (typeof value !== "string") {
    return false;
  }
  const trimmed = value.trim();
  if (trimmed.length < 2) {
    return false;
  }
  if (trimmed.includes("@")) {
    return false;
  }
  // Partie locale d'email typique sans espace (ex. jean.dupont)
  if (!/\s/.test(trimmed) && /^[a-z0-9._+-]+$/i.test(trimmed)) {
    return false;
  }
  return true;
}

export function normalizeCivilName(value: string): string {
  return value.replace(/\s+/g, " ").trim();
}
