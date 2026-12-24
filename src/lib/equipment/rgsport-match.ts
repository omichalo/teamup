import { partnerMatchForCategory } from "./categories";
import type { EquipmentCategory, EquipmentPartnerMatch } from "./types";
import type { RgSportIndexEntry } from "./rgsport-lookup";

const FILLER_TOKENS = new Set([
  "revetement",
  "raquette",
  "bois",
  "andro",
  "tibhar",
  "donic",
  "xiom",
  "yasaka",
  "gewo",
  "hallmark",
  "joola",
  "butterfly",
  "stiga",
  "victas",
  "cornilleau",
  "falco",
  "montee",
  "chaussures",
]);

export function normalizeRgSportText(value: string): string {
  return value
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .replace(/\s+/g, " ");
}

export function tokenizeRgSportText(value: string): string[] {
  const normalized = normalizeRgSportText(value);
  return normalized ? normalized.split(" ") : [];
}

const HANDLE_TOKENS = new Set(["concave", "droit", "anatomique"]);
const OPTIONAL_SPEED_TOKENS = new Set(["off", "def"]);
const TOKEN_ALIASES: Record<string, string> = {
  cl: "ci",
  jaehyoun: "jaehyun",
  kids: "kid",
  tech: "tecs",
  ar: "allround",
};

function matchTokens(value: string): string[] {
  return tokenizeRgSportText(value)
    .filter((token) => !HANDLE_TOKENS.has(token))
    .map((token) => TOKEN_ALIASES[token] ?? token);
}

function compactRgSportText(value: string): string {
  return matchTokens(value).join("");
}

function categoryCompatible(
  category: EquipmentCategory,
  slug: string,
  partnerMatch?: EquipmentPartnerMatch | null
): boolean {
  const match = partnerMatch ?? partnerMatchForCategory(category);
  const normalized = normalizeRgSportText(slug);
  if (match === "bois") return normalized.startsWith("bois ");
  if (match === "raquettes") return normalized.startsWith("raquette ");
  if (match === "revetements") {
    return !normalized.startsWith("bois ") && !normalized.startsWith("raquette ");
  }
  return true;
}

function leftoverTokens(
  clubName: string,
  slug: string,
  compactHit: boolean
): string[] {
  const clubTokens = new Set(matchTokens(clubName));
  const clubCompact = compactRgSportText(clubName);
  return matchTokens(slug).filter((token) => {
    if (FILLER_TOKENS.has(token) || clubTokens.has(token)) return false;
    if (compactHit && clubCompact.includes(token)) return false;
    return true;
  });
}

function isCandidate(clubName: string, slug: string): boolean {
  const normalizedSlug = normalizeRgSportText(slug);
  if (normalizedSlug.includes("lot de")) return false;
  const clubTokens = matchTokens(clubName);
  if (clubTokens.length === 0) return false;
  const slugTokens = matchTokens(slug);
  const clubCompact = compactRgSportText(clubName);
  const slugCompact = compactRgSportText(slug);
  const allTokens = clubTokens.every((token) => slugTokens.includes(token));
  const compactHit = clubCompact.length >= 4 && slugCompact.includes(clubCompact);
  if (!allTokens && !compactHit) return false;
  return leftoverTokens(clubName, slug, compactHit).every((token) =>
    OPTIONAL_SPEED_TOKENS.has(token)
  );
}

function uniqueBySlug(entries: RgSportIndexEntry[]): RgSportIndexEntry[] {
  const seen = new Set<string>();
  const unique: RgSportIndexEntry[] = [];
  for (const entry of entries) {
    const key = normalizeRgSportText(entry.slug || entry.label);
    if (seen.has(key)) continue;
    seen.add(key);
    unique.push(entry);
  }
  return unique;
}

export function matchRgSportCatalogProduct(
  entries: RgSportIndexEntry[],
  product: {
    name: string;
    category: EquipmentCategory;
    tracksStock?: boolean;
    partnerMatch?: EquipmentPartnerMatch | null;
  }
): RgSportIndexEntry | null {
  if (product.tracksStock === false) return null;
  const candidates = uniqueBySlug(
    entries.filter((entry) => isCandidate(product.name, entry.slug || entry.label))
  );
  if (candidates.length === 0) return null;
  if (candidates.length === 1) return candidates[0] ?? null;
  const compatible = candidates.filter((entry) =>
    categoryCompatible(
      product.category,
      entry.slug || entry.label,
      product.partnerMatch
    )
  );
  if (compatible.length === 1) return compatible[0] ?? null;
  return null;
}
