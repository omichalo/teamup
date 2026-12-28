import { jsonNoStore } from "@/lib/http/cache-headers";

export async function readJsonBody(
  req: Request
): Promise<{ ok: true; body: unknown } | { ok: false; response: ReturnType<typeof jsonNoStore> }> {
  try {
    return { ok: true, body: await req.json() };
  } catch {
    return {
      ok: false,
      response: jsonNoStore({ error: "JSON invalide" }, { status: 400 }),
    };
  }
}
