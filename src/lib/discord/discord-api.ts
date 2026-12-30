import { isDiscordDryRun } from "@/lib/outbound-safety";

const DISCORD_API_PREFIX = "https://discord.com/api/";

function jsonResponse(body: unknown, status = 200): Response {
  const payload = JSON.stringify(body);
  if (typeof Response === "function") {
    return new Response(payload, {
      status,
      headers: { "Content-Type": "application/json" },
    });
  }
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => JSON.parse(payload) as unknown,
    text: async () => payload,
  } as Response;
}

function discordPath(url: string): string {
  try {
    return new URL(url).pathname;
  } catch {
    return url;
  }
}

function fakeDiscordResponse(url: string, method: string): Response {
  const path = discordPath(url);
  if (
    method === "GET" &&
    (path.endsWith("/members") ||
      path.endsWith("/channels") ||
      path.endsWith("/roles"))
  ) {
    return jsonResponse([]);
  }
  return jsonResponse({ id: "dry-run", dryRun: true });
}

export function hasDiscordBotConfig(requireServerId: boolean): boolean {
  if (isDiscordDryRun()) {
    return true;
  }
  const token = process.env.DISCORD_TOKEN?.trim();
  if (!token) {
    return false;
  }
  if (requireServerId && !process.env.DISCORD_SERVER_ID?.trim()) {
    return false;
  }
  return true;
}

export function discordBotAuthHeaders(): Record<string, string> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };
  const token = process.env.DISCORD_TOKEN?.trim();
  if (token) {
    headers.Authorization = `Bot ${token}`;
  }
  return headers;
}

/** Appel Discord. En dry-run, aucun réseau et aucun secret n'est requis. */
export async function discordApiFetch(
  url: string,
  init: RequestInit = {}
): Promise<Response> {
  if (!url.startsWith(DISCORD_API_PREFIX)) {
    throw new Error("URL Discord refusée");
  }
  const method = (init.method ?? "GET").toUpperCase();
  if (isDiscordDryRun()) {
    console.info(`[discord-dry-run] ${method} ${discordPath(url)}`);
    return fakeDiscordResponse(url, method);
  }
  return fetch(url, init);
}
