export const runtime = "nodejs";

import { cookies } from "next/headers";
import { jsonNoStore } from "@/lib/http/cache-headers";
import { adminAuth } from "@/lib/firebase-admin";
import { hasAnyRole, resolveRole, USER_ROLES } from "@/lib/auth/roles";
import { openApiSpec } from "@/lib/openapi";

/** Spec OpenAPI : même périmètre que la page /swagger (administrateurs). */
export async function GET() {
  const cookieStore = await cookies();
  const sessionCookie = cookieStore.get("__session")?.value;
  if (!sessionCookie) {
    return jsonNoStore({ error: "Authentification requise" }, { status: 401 });
  }

  try {
    const decoded = await adminAuth.verifySessionCookie(sessionCookie, true);
    const role = resolveRole(decoded.role as string | undefined);
    if (!hasAnyRole(role, [USER_ROLES.ADMIN])) {
      return jsonNoStore({ error: "Accès refusé" }, { status: 403 });
    }
  } catch {
    return jsonNoStore({ error: "Session invalide" }, { status: 401 });
  }

  return jsonNoStore(openApiSpec, { status: 200 });
}
