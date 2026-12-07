import { cookies } from "next/headers";
import { jsonNoStore } from "@/lib/http/cache-headers";
import { adminAuth, getFirestoreAdmin } from "@/lib/firebase-admin";
import { hasAnyRole, resolveRole, type UserRole } from "@/lib/auth/roles";
import {
  EXPENSE_MANAGER_ROLES,
  EXPENSE_SUBMITTER_ROLES,
} from "./access";

export type ExpenseSessionAuth = {
  uid: string;
  role: UserRole;
  email: string | null;
  tokenName: string | null;
  db: ReturnType<typeof getFirestoreAdmin>;
};

async function requireExpenseRoles(
  allowed: readonly UserRole[]
): Promise<
  | { ok: true; session: ExpenseSessionAuth }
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

export function requireExpenseSubmitter() {
  return requireExpenseRoles(EXPENSE_SUBMITTER_ROLES);
}

export function requireExpenseManager() {
  return requireExpenseRoles(EXPENSE_MANAGER_ROLES);
}

export function invalidOriginResponse() {
  return jsonNoStore({ error: "Invalid origin" }, { status: 403 });
}
