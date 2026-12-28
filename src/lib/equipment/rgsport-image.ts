const USER_AGENT = "TeamUp-SQYPing/1.0 (club catalog helper)";
const MAX_BYTES = 5 * 1024 * 1024;
const ALLOWED_HOSTS = new Set([
  "www.rgsport-boutique.com",
  "rgsport-boutique.com",
  "clients2c.mcn-info.com",
]);

export function assertAllowedRgSportImageUrl(rawUrl: string): URL {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    throw new Error("URL photo RG Sport invalide");
  }
  if (parsed.protocol !== "https:") {
    throw new Error("URL photo RG Sport invalide");
  }
  const host = parsed.hostname.toLowerCase();
  const allowed =
    ALLOWED_HOSTS.has(host) ||
    /^clients\d+\.mcn-info\.com$/.test(host);
  if (!allowed) {
    throw new Error("Hôte photo RG Sport non autorisé");
  }
  return parsed;
}

export async function downloadRgSportImage(rawUrl: string): Promise<Buffer> {
  const url = assertAllowedRgSportImageUrl(rawUrl);
  const response = await fetch(url, {
    headers: { "User-Agent": USER_AGENT, Accept: "image/webp,image/jpeg,image/png" },
    redirect: "follow",
    signal: AbortSignal.timeout(12_000),
  });
  if (!response.ok) {
    throw new Error("Photo RG Sport indisponible");
  }
  if (response.url) {
    assertAllowedRgSportImageUrl(response.url);
  }
  const buffer = Buffer.from(await response.arrayBuffer());
  if (buffer.byteLength === 0 || buffer.byteLength > MAX_BYTES) {
    throw new Error("Image trop volumineuse (max 5 Mo)");
  }
  return buffer;
}
