import { APP_VERSION } from "@/lib/app-version";
import { jsonNoStore } from "@/lib/http/cache-headers";

export const runtime = "nodejs";

export async function GET() {
  return jsonNoStore(
    { ok: true, version: APP_VERSION, timestamp: new Date().toISOString() },
    { status: 200 }
  );
}
