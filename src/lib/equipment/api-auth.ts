import { notFound } from "next/navigation";
import { getEquipmentReleaseMode } from "./release-mode-server";
import { equipmentCapabilityAllowed, type EquipmentCapability } from "./release-mode";
import { cookies } from "next/headers";
import { jsonNoStore } from "@/lib/http/cache-headers";
import { adminAuth, getFirestoreAdmin } from "@/lib/firebase-admin";
import { hasAnyRole, resolveRole, type UserRole } from "@/lib/auth/roles";
import {
  EQUIPMENT_BACKOFFICE_ROLES,
  EQUIPMENT_CATALOG_PREVIEW_ROLES,
  EQUIPMENT_PAYMENT_ROLES,
  EQUIPMENT_SHOP_ROLES,
  EQUIPMENT_STAFF_ROLES,
} from "./access";

export type EquipmentSessionAuth = {
  uid: string;
  role: UserRole;
  email: string | null;
  tokenName: string | null;
  db: ReturnType<typeof getFirestoreAdmin>;
};

async function requireEquipmentRoles(
  allowed: readonly UserRole[],
  capability: EquipmentCapability = "sales"
): Promise<
  | { ok: true; session: EquipmentSessionAuth }
  | { ok: false; response: ReturnType<typeof jsonNoStore> }
> {
  const cookieStore = await cookies();
  const sessionCookie = cookieStore.get("__session")?.value;

  if (!sessionCookie) {
    return {
      ok: false,
      response: jsonNoStore({ error: "Authentification requise" }, { status: 401 }),
    };
  }

  try {
    const decoded = await adminAuth.verifySessionCookie(sessionCookie, true);
    if (!decoded.email_verified) {
      return {
        ok: false,
        response: jsonNoStore({ error: "Email non vérifié" }, { status: 403 }),
      };
    }

    const role = resolveRole(decoded.role as string | undefined);
    if (!hasAnyRole(role, allowed)) {
      return {
        ok: false,
        response: jsonNoStore({ error: "Accès refusé" }, { status: 403 }),
      };
    }

    const mode = await getEquipmentReleaseMode();
    if (!equipmentCapabilityAllowed(mode, capability, role)) {
      return { ok: false, response: shopUnavailableResponse() };
    }

    return {
      ok: true,
      session: {
        uid: decoded.uid,
        role,
        email: typeof decoded.email === "string" ? decoded.email : null,
        tokenName: typeof decoded.name === "string" ? decoded.name : null,
        db: getFirestoreAdmin(),
      },
    };
  } catch {
    return {
      ok: false,
      response: jsonNoStore({ error: "Session invalide" }, { status: 401 }),
    };
  }
}

export function requireEquipmentShop(capability: EquipmentCapability = "sales") {
  return requireEquipmentRoles(EQUIPMENT_SHOP_ROLES, capability);
}

export function requireEquipmentStaff(capability: EquipmentCapability = "sales") {
  return requireEquipmentRoles(EQUIPMENT_STAFF_ROLES, capability);
}

export function requireEquipmentBackoffice() {
  return requireEquipmentRoles(EQUIPMENT_BACKOFFICE_ROLES);
}

export function requireEquipmentPayment() {
  return requireEquipmentRoles(EQUIPMENT_PAYMENT_ROLES);
}

export function invalidOriginResponse() {
  return jsonNoStore({ error: "Invalid origin" }, { status: 403 });
}

function shopUnavailableResponse() {
  return jsonNoStore({ error: "Boutique indisponible" }, { status: 404 });
}

/** Public catalogue in open mode; only verified admin and secretary sessions in preparation. */
export async function publicEquipmentCatalogResponse() {
  const mode = await getEquipmentReleaseMode();
  if (mode === "open") return null;
  if (mode === "preparation") {
    const auth = await requireEquipmentRoles(EQUIPMENT_CATALOG_PREVIEW_ROLES, "catalog");
    if (auth.ok) return null;
  }
  return shopUnavailableResponse();
}

/** Guard every page independently of the client navigation and middleware. */
export async function requireEquipmentPage(capability: EquipmentCapability) {
  if (capability === "catalog") {
    if (await publicEquipmentCatalogResponse()) notFound();
  } else if ((await getEquipmentReleaseMode()) !== "open") {
    notFound();
  }
}
