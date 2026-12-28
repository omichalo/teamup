import type { Firestore } from "firebase-admin/firestore";
import { EQUIPMENT_RGSPORT_CACHE_COLLECTION } from "./collections";
import { tokenizeRgSportText } from "./rgsport-match";

const SITEMAP_URL = "https://www.rgsport-boutique.com/sitemap.xml";
const USER_AGENT = "TeamUp-SQYPing/1.0 (club catalog helper)";
const PRODUCT_PATH = /\/produit\/(\d+)\/([^/?#]+)/;

export type RgSportIndexEntry = {
  id: string;
  slug: string;
  url: string;
  label: string;
};

export type RgSportProductHint = {
  id: string;
  name: string;
  url: string;
  publicPriceCents: number | null;
  imageUrl: string | null;
  imageUrls: string[];
  sku: string | null;
  description: string;
};

function decodeSlug(slug: string): string {
  return decodeURIComponent(slug).replace(/-/g, " ");
}

function parseSitemap(xml: string): RgSportIndexEntry[] {
  const entries: RgSportIndexEntry[] = [];
  const locRe = /<loc>([^<]+)<\/loc>/g;
  let match: RegExpExecArray | null;
  while ((match = locRe.exec(xml))) {
    const url = match[1] ?? "";
    const path = PRODUCT_PATH.exec(url);
    if (!path) continue;
    entries.push({
      id: path[1] ?? "",
      slug: path[2] ?? "",
      url,
      label: decodeSlug(path[2] ?? ""),
    });
  }
  return entries;
}

async function fetchText(url: string): Promise<string> {
  const response = await fetch(url, {
    headers: { "User-Agent": USER_AGENT, Accept: "text/html,application/xml" },
  });
  if (!response.ok) {
    throw new Error("Fiche RG Sport indisponible");
  }
  return response.text();
}

export async function loadRgSportIndex(
  db: Firestore
): Promise<RgSportIndexEntry[]> {
  const ref = db.collection(EQUIPMENT_RGSPORT_CACHE_COLLECTION).doc("sitemap");
  const snap = await ref.get();
  const cachedAt = typeof snap.data()?.cachedAt === "string" ? snap.data()!.cachedAt : "";
  const ageMs = cachedAt ? Date.now() - Date.parse(cachedAt) : Number.POSITIVE_INFINITY;
  if (snap.exists && Array.isArray(snap.data()?.entries) && ageMs < 24 * 60 * 60 * 1000) {
    return snap.data()!.entries as RgSportIndexEntry[];
  }
  const xml = await fetchText(SITEMAP_URL);
  const entries = parseSitemap(xml);
  await ref.set({ entries, cachedAt: new Date().toISOString() });
  return entries;
}

const SEARCH_STOPWORDS = new Set([
  "a",
  "au",
  "aux",
  "de",
  "des",
  "du",
  "en",
  "et",
  "la",
  "le",
  "les",
  "pour",
]);

const SEARCH_FILLERS = new Set([
  "bois",
  "raquette",
  "revetement",
  "revetements",
]);

const SEARCH_ALIASES: Record<string, string> = {
  thibar: "tibhar",
  shangai: "shanghai",
  cl: "ci",
};

function searchTokens(value: string): string[] {
  return tokenizeRgSportText(value)
    .filter((token) => !SEARCH_STOPWORDS.has(token))
    .map((token) => SEARCH_ALIASES[token] ?? token);
}

function haystackTokens(entry: RgSportIndexEntry): string[] {
  return searchTokens(`${entry.label} ${entry.slug} ${entry.id}`);
}

function tokenHits(
  queryToken: string,
  haystack: string[],
  allowPrefix: boolean
): boolean {
  return haystack.some(
    (token) =>
      token === queryToken ||
      (allowPrefix && queryToken.length >= 3 && token.startsWith(queryToken))
  );
}

function matchesTokens(
  queryTokens: string[],
  entry: RgSportIndexEntry,
  allowPrefix: boolean
): boolean {
  const haystack = haystackTokens(entry);
  return queryTokens.every((token) =>
    tokenHits(token, haystack, allowPrefix)
  );
}

function leftoverCount(
  queryTokens: string[],
  entry: RgSportIndexEntry
): number {
  const query = new Set(queryTokens);
  return haystackTokens(entry).filter((token) => !query.has(token)).length;
}

function distinctiveScore(
  distinctive: string[],
  entry: RgSportIndexEntry
): number {
  const haystack = haystackTokens(entry);
  return distinctive.filter((token) => tokenHits(token, haystack, false))
    .length;
}

function bestDistinctiveHits(
  entries: RgSportIndexEntry[],
  distinctive: string[]
): RgSportIndexEntry[] {
  const scored = entries.map((entry) => ({
    entry,
    score: distinctiveScore(distinctive, entry),
  }));
  const best = scored.reduce((max, item) => Math.max(max, item.score), 0);
  const minimum = distinctive.length >= 2 ? 2 : 1;
  if (best < minimum) return [];
  return scored
    .filter((item) => item.score === best)
    .map((item) => item.entry);
}

export function searchRgSportIndex(
  entries: RgSportIndexEntry[],
  query: string
): RgSportIndexEntry[] {
  const raw = query.trim();
  if (raw.length < 2) return [];
  const q = raw.toLowerCase();
  const queryTokens = searchTokens(raw);
  if (queryTokens.length === 0) return [];

  const substringHits = entries.filter(
    (entry) =>
      entry.label.toLowerCase().includes(q) ||
      entry.id.includes(q) ||
      entry.slug.toLowerCase().includes(q)
  );
  const allowPrefix = queryTokens.length === 1;
  const tokenHitsAll = entries.filter((entry) =>
    matchesTokens(queryTokens, entry, allowPrefix)
  );
  const distinctive = queryTokens.filter(
    (token) => token.length >= 3 && !SEARCH_FILLERS.has(token)
  );
  const fallbackHits =
    tokenHitsAll.length === 0 && distinctive.length > 0
      ? bestDistinctiveHits(entries, distinctive)
      : [];
  const ranked = [...tokenHitsAll, ...substringHits, ...fallbackHits];
  const seen = new Set<string>();
  const unique: RgSportIndexEntry[] = [];
  for (const entry of ranked) {
    if (seen.has(entry.id)) continue;
    seen.add(entry.id);
    unique.push(entry);
  }
  unique.sort((left, right) => {
    const leftScore = leftoverCount(queryTokens, left);
    const rightScore = leftoverCount(queryTokens, right);
    if (leftScore !== rightScore) return leftScore - rightScore;
    return left.label.localeCompare(right.label, "fr");
  });
  return unique.slice(0, 20);
}

function parsePublicPriceCents(html: string): number | null {
  const meta = html.match(
    /property=["']product:price:amount["'][^>]*content=["']([^"']+)["']/i
  ) ?? html.match(/itemprop=["']price["'][^>]*content=["']([^"']+)["']/i);
  const raw = meta?.[1] ?? html.match(/"price"\s*:\s*"([^"]+)"/)?.[1];
  if (!raw) return null;
  const amount = Number(String(raw).replace(",", ".").replace(/[^\d.]/g, ""));
  if (!Number.isFinite(amount) || amount <= 0) return null;
  return Math.round(amount * 100);
}

function parseName(html: string): string {
  const og = html.match(/property=["']og:title["'][^>]*content=["']([^"']+)["']/i);
  if (og?.[1]) return og[1].replace(/\s+\|\s+RG Sport\s*$/i, "").trim();
  const title = html.match(/<title>([^<]+)<\/title>/i);
  return (title?.[1] ?? "Article RG Sport").replace(/\s+[|\-].*$/, "").trim();
}

function parseImage(html: string): string | null {
  const og =
    html.match(/property=["']og:image["'][^>]*content=["']([^"']+)["']/i) ??
    html.match(/content=["']([^"']+)["'][^>]*property=["']og:image["']/i);
  return og?.[1] ?? null;
}

function uniqueUrls(urls: string[]): string[] {
  const seen = new Set<string>();
  const unique: string[] = [];
  for (const url of urls) {
    const trimmed = url.trim();
    if (!trimmed || seen.has(trimmed)) continue;
    seen.add(trimmed);
    unique.push(trimmed);
  }
  return unique.slice(0, 6);
}

function parseJsonLdProduct(html: string): Record<string, unknown> | null {
  const blocks = html.matchAll(
    /<script type=["']application\/ld\+json["']>([\s\S]*?)<\/script>/gi
  );
  for (const block of blocks) {
    const raw = block[1]?.trim();
    if (!raw) continue;
    try {
      const parsed = JSON.parse(raw) as unknown;
      const items = Array.isArray(parsed) ? parsed : [parsed];
      for (const item of items) {
        if (
          item &&
          typeof item === "object" &&
          (item as { "@type"?: unknown })["@type"] === "Product"
        ) {
          return item as Record<string, unknown>;
        }
      }
    } catch {
      continue;
    }
  }
  return null;
}

function decodeHtmlEntities(value: string): string {
  return value
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">");
}

export function parseRgSportDescription(html: string): string {
  const product = parseJsonLdProduct(html);
  const raw =
    (typeof product?.description === "string" && product.description) ||
    html.match(/property=["']og:description["'][^>]*content=["']([^"']+)["']/i)?.[1] ||
    "";
  const text = decodeHtmlEntities(raw.replace(/<[^>]+>/g, " "))
    .replace(/\s+/g, " ")
    .trim();
  if (text.length <= 800) return text;
  return `${text.slice(0, 797).trim()}…`;
}

export function parseRgSportProductMedia(html: string): {
  imageUrls: string[];
  sku: string | null;
  description: string;
} {
  const product = parseJsonLdProduct(html);
  const jsonImages = Array.isArray(product?.image)
    ? product.image.filter((value): value is string => typeof value === "string")
    : typeof product?.image === "string"
      ? [product.image]
      : [];
  const og = parseImage(html);
  const imageUrls = uniqueUrls([...(og ? [og] : []), ...jsonImages]);
  const skuRaw =
    (typeof product?.sku === "string" && product.sku) ||
    html.match(/"sku"\s*:\s*"([^"]+)"/)?.[1] ||
    html.match(/"reference"\s*:\s*"([^"]+)"/)?.[1] ||
    null;
  const sku = skuRaw?.trim() ? skuRaw.trim().toUpperCase() : null;
  return { imageUrls, sku, description: parseRgSportDescription(html) };
}

function isCompleteHint(hint: RgSportProductHint): boolean {
  return (
    Array.isArray(hint.imageUrls) && "sku" in hint && "description" in hint
  );
}

export async function fetchRgSportProductHint(
  db: Firestore,
  productId: string
): Promise<RgSportProductHint | null> {
  const cacheRef = db
    .collection(EQUIPMENT_RGSPORT_CACHE_COLLECTION)
    .doc(`product-${productId}`);
  const cached = await cacheRef.get();
  const cachedHint = cached.exists
    ? (cached.data()?.hint as RgSportProductHint | undefined)
    : undefined;
  if (cachedHint && isCompleteHint(cachedHint)) {
    return cachedHint;
  }
  const index = await loadRgSportIndex(db);
  const entry = index.find((item) => item.id === productId);
  if (!entry) return null;
  const html = await fetchText(entry.url);
  const media = parseRgSportProductMedia(html);
  const hint: RgSportProductHint = {
    id: entry.id,
    name: parseName(html),
    url: entry.url,
    publicPriceCents: parsePublicPriceCents(html),
    imageUrl: media.imageUrls[0] ?? parseImage(html),
    imageUrls: media.imageUrls,
    sku: media.sku,
    description: media.description,
  };
  await cacheRef.set({ hint, cachedAt: new Date().toISOString() });
  return hint;
}
