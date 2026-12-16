import type { CampMemberSearchHit } from "./types";

/** Filtre client-side du catalogue adhérents (sans deps serveur). */
export function filterMemberCatalog(
  catalog: CampMemberSearchHit[],
  query: string
): CampMemberSearchHit[] {
  const needle = query
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .trim();
  if (needle.length < 2) return [];
  const tokens = needle.split(/\s+/).filter(Boolean);

  const hits: CampMemberSearchHit[] = [];
  for (const member of catalog) {
    const haystack = `${member.firstName} ${member.lastName}`
      .normalize("NFD")
      .replace(/\p{Diacritic}/gu, "")
      .toLowerCase();
    if (!tokens.every((token) => haystack.includes(token))) continue;
    hits.push(member);
    if (hits.length >= 20) break;
  }
  return hits;
}
