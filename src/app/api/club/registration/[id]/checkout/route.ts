export const runtime = "nodejs";

import { cookies } from "next/headers";
import { jsonNoStore } from "@/lib/http/cache-headers";
import { adminAuth, getFirestoreAdmin } from "@/lib/firebase-admin";
import { resolveRole } from "@/lib/auth/roles";
import { validateOrigin } from "@/lib/auth/csrf-utils";
import { checkRateLimit } from "@/lib/auth/rate-limit";
import { effectiveLinkedAccountUids } from "@/lib/club-registration/effective-linked-accounts";
import { canAccessClubRegistration } from "@/lib/club-registration/registration-access";
import { getAppBaseUrl } from "@/lib/club-registration/stripe";
import { openSelfServiceCheckout } from "@/lib/club-registration/payment/open-self-service-checkout";
import {
  RegistrationCheckoutLockBusyError,
  withRegistrationCheckoutLock,
} from "@/lib/club-registration/payment/registration-checkout-lock";

const COLLECTION = "clubRegistrations";

/**
 * POST /api/club/registration/[id]/checkout
 * Génère un lien Stripe Checkout pour le soumettant du dossier (sans e-mail).
 */
export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    if (!validateOrigin(req)) {
      return jsonNoStore({ error: "Invalid origin" }, { status: 403 });
    }

    const cookieStore = await cookies();
    const sessionCookie = cookieStore.get("__session")?.value;
    if (!sessionCookie) {
      return jsonNoStore({ error: "Authentification requise" }, { status: 401 });
    }

    const decoded = await adminAuth.verifySessionCookie(sessionCookie, true);
    if (!decoded.email_verified) {
      return jsonNoStore({ error: "Email non vérifié" }, { status: 403 });
    }
    const role = resolveRole(decoded.role as string | undefined);
    const { id } = await context.params;

    const rate = checkRateLimit(`club-checkout:${decoded.uid}:${id}`, 5, 15 * 60 * 1000);
    if (!rate.allowed) {
      return jsonNoStore(
        { error: "Trop de demandes de paiement. Réessayez dans quelques minutes." },
        { status: 429 }
      );
    }

    const db = getFirestoreAdmin();
    const docRef = db.collection(COLLECTION).doc(id);
    const snap = await docRef.get();
    if (!snap.exists) {
      return jsonNoStore({ error: "Dossier introuvable" }, { status: 404 });
    }

    const data = snap.data() ?? {};
    const linkedAccountUids = effectiveLinkedAccountUids(data);
    if (!canAccessClubRegistration(role, linkedAccountUids, decoded.uid)) {
      return jsonNoStore({ error: "Accès refusé" }, { status: 403 });
    }

    const result = await withRegistrationCheckoutLock(db, id, () =>
      openSelfServiceCheckout({
        req,
        db,
        docRef,
        registrationId: id,
        actorUid: decoded.uid,
        fallbackData: data,
        baseUrl: getAppBaseUrl(req),
      })
    );

    return jsonNoStore(result.body, { status: result.status });
  } catch (error) {
    if (error instanceof RegistrationCheckoutLockBusyError) {
      return jsonNoStore({ error: error.message }, { status: 503 });
    }
    console.error("[api/club/registration/checkout]", error);
    return jsonNoStore(
      { error: "Impossible d'ouvrir la page de paiement" },
      { status: 500 }
    );
  }
}
