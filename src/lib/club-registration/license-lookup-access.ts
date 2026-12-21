import { cookies } from "next/headers";
import { adminAuth } from "@/lib/firebase-admin";
import { resolveRole } from "@/lib/auth/roles";
import { canAccessRegistrationsSpreadsheet } from "@/lib/club-registration/registration-access";
import { canAccessLicenseValidation } from "@/lib/license-validation/access";

/**
 * Le détail des conflits (nom, statut, id) est réservé au staff qui traite
 * les dossiers. Le formulaire public ne reçoit que les compteurs.
 */
export async function canSeeLicenseLookupConflictDetails(): Promise<boolean> {
  const sessionCookie = (await cookies()).get("__session")?.value;
  if (!sessionCookie) {
    return false;
  }

  try {
    const decoded = await adminAuth.verifySessionCookie(sessionCookie, true);
    if (!decoded.email_verified) {
      return false;
    }
    const role = resolveRole(decoded.role as string | undefined);
    return (
      canAccessRegistrationsSpreadsheet(role) || canAccessLicenseValidation(role)
    );
  } catch {
    return false;
  }
}
