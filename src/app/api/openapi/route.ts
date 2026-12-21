export const runtime = "nodejs";

import { jsonNoStore } from "@/lib/http/cache-headers";
import { withAuth } from "@/lib/auth/api-utils";
import { USER_ROLES } from "@/lib/auth/roles";
import { openApiSpec } from "@/lib/openapi";

/** Spec OpenAPI : même périmètre que la page /swagger (administrateurs). */
export const GET = withAuth(
  async () => jsonNoStore(openApiSpec, { status: 200 }),
  [USER_ROLES.ADMIN]
);
