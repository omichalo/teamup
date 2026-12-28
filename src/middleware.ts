import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { adminAuth } from "@/lib/firebase-admin";
import {
  USER_ROLES,
  resolveRole,
  hasAnyRole,
  hasPlayerLikeAccess,
  type UserRole,
} from "@/lib/auth/roles";
import { validateInternalRedirect } from "@/lib/auth/redirect-utils";
import { applyNoStoreHeaders } from "@/lib/http/cache-headers";
import { canAccessEquipmentBackoffice } from "@/lib/equipment/access";
import { isPublicEquipmentShopPath } from "@/lib/equipment/public-shop-path";
import { isStripeCheckoutReturn } from "@/lib/stripe/checkout-return";
import {
  CLUB_REGISTRATION_MANAGER_ROLES,
  CLUB_REGISTRATION_SPREADSHEET_ROLES,
} from "@/lib/club-registration/registration-access";
import { LICENSE_VALIDATION_ROLES } from "@/lib/license-validation/access";
import {
  ATTENDANCE_LEAD_MANAGER_ROLES,
  ATTENDANCE_OPERATOR_ROLES,
} from "@/lib/attendance/access";
import { EXPENSE_MANAGER_ROLES } from "@/lib/expenses/access";
import { CAMP_VIEWER_ROLES } from "@/lib/camps/access";
import { UNREGISTERED_PLAY_FOLLOW_UP_ROLES } from "@/lib/championship/access";

const PROTECTED_PREFIXES = [
  "/dashboard",
  "/admin",
  "/compositions",
  "/disponibilites",
  "/equipes",
  "/joueurs",
  "/joueurs-firestore",
  "/joueur",
  "/settings",
  "/club",
  "/swagger",
];

// Routes publiques (préfixe) qui ne nécessitent pas d'authentification.
// Inclut le formulaire d'inscription au club, qui adopte un parcours hybride :
// remplissage anonyme autorisé, l'authentification ne sera exigée qu'à la soumission.
const PUBLIC_ROUTES = [
  "/login",
  "/signup",
  "/reset",
  "/reset-password",
  "/auth/verify-email",
  "/resend-verification",
  "/club/inscription",
];

// Routes publiques en match exact (utile pour les pages-redirections).
const PUBLIC_EXACT_ROUTES = ["/club"];

function matchesRoute(pathname: string, route: string): boolean {
  return pathname === route || pathname.startsWith(`${route}/`);
}

function redirect(req: NextRequest, pathname: string, login = false) {
  const url = req.nextUrl.clone();
  url.pathname = pathname;
  url.search = "";
  if (login) {
    url.searchParams.set(
      "next",
      validateInternalRedirect(req.nextUrl.pathname + req.nextUrl.search),
    );
  }
  return applyNoStoreHeaders(NextResponse.redirect(url));
}

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  // Exclure les routes publiques
  if (
    PUBLIC_EXACT_ROUTES.includes(pathname) ||
    PUBLIC_ROUTES.some((route) => matchesRoute(pathname, route)) ||
    isPublicEquipmentShopPath(pathname)
  ) {
    return NextResponse.next();
  }

  // Protéger la racine et les autres préfixes protégés
  const isProtected =
    pathname === "/" ||
    PROTECTED_PREFIXES.some((p) => matchesRoute(pathname, p));

  if (!isProtected) {
    return NextResponse.next();
  }

  const cookie = req.cookies.get("__session")?.value;
  if (!cookie) {
    // Retour Stripe : SameSite=Strict n’envoie pas le cookie sur ce GET.
    // La page reste derrière AuthGuard ; les fetch same-site suivants ont le cookie.
    if (
      isStripeCheckoutReturn(pathname, req.nextUrl.searchParams.get("payment"))
    ) {
      return applyNoStoreHeaders(NextResponse.next());
    }
    return redirect(req, "/login", true);
  }

  try {
    const decoded = await adminAuth.verifySessionCookie(cookie, true);
    if (!decoded.email_verified) throw new Error("not verified");

    const role = resolveRole(decoded.role as string | undefined);

    // Vérification de rôle pour la route /admin (admin uniquement)
    if (
      matchesRoute(pathname, "/admin") ||
      matchesRoute(pathname, "/swagger")
    ) {
      if (!hasAnyRole(role, [USER_ROLES.ADMIN])) {
        // Rediriger vers la page d'accueil si l'utilisateur n'est pas admin
        return redirect(req, "/");
      }
    }

    // Vérification de rôle pour les pages admin/coach (compositions, disponibilites, joueurs, equipes)
    const adminCoachPages = [
      "/compositions",
      "/disponibilites",
      "/joueurs",
      "/joueurs-firestore",
      "/equipes",
    ];
    if (adminCoachPages.some((page) => matchesRoute(pathname, page))) {
      if (!hasAnyRole(role, [USER_ROLES.ADMIN, USER_ROLES.COACH])) {
        // Rediriger vers la page joueur si l'utilisateur est un joueur, sinon vers la page d'accueil
        return redirect(req, hasPlayerLikeAccess(role) ? "/joueur" : "/");
      }
    }

    if (
      matchesRoute(pathname, "/club/materiel/gestion") &&
      !canAccessEquipmentBackoffice(role)
    ) {
      return redirect(req, "/");
    }

    const clubRoleGates: Array<{ prefix: string; roles: readonly UserRole[] }> =
      [
        {
          prefix: "/club/demandes-adhesion",
          roles: CLUB_REGISTRATION_MANAGER_ROLES,
        },
        {
          prefix: "/club/parametrage-inscription",
          roles: CLUB_REGISTRATION_MANAGER_ROLES,
        },
        {
          prefix: "/club/export-comptable",
          roles: CLUB_REGISTRATION_MANAGER_ROLES,
        },
        {
          prefix: "/club/adhesions-tableau",
          roles: CLUB_REGISTRATION_SPREADSHEET_ROLES,
        },
        {
          prefix: "/club/statistiques-adherents",
          roles: CLUB_REGISTRATION_SPREADSHEET_ROLES,
        },
        {
          prefix: "/club/validations-licence",
          roles: LICENSE_VALIDATION_ROLES,
        },
        {
          prefix: "/club/presences/essais",
          roles: ATTENDANCE_LEAD_MANAGER_ROLES,
        },
        { prefix: "/club/presences", roles: ATTENDANCE_OPERATOR_ROLES },
        { prefix: "/club/creneaux", roles: ATTENDANCE_OPERATOR_ROLES },
        {
          prefix: "/club/notes-de-frais/gestion",
          roles: EXPENSE_MANAGER_ROLES,
        },
        { prefix: "/club/stages", roles: CAMP_VIEWER_ROLES },
        {
          prefix: "/club/matchs-hors-inscription",
          roles: UNREGISTERED_PLAY_FOLLOW_UP_ROLES,
        },
      ];
    for (const gate of clubRoleGates) {
      if (
        matchesRoute(pathname, gate.prefix) &&
        !hasAnyRole(role, gate.roles)
      ) {
        return redirect(req, hasPlayerLikeAccess(role) ? "/joueur" : "/");
      }
    }

    return applyNoStoreHeaders(NextResponse.next());
  } catch {
    return redirect(req, "/login", true);
  }
}

export const config = {
  // Firebase Admin uses Node.js APIs. Next.js 15.5 supports Node middleware.
  runtime: "nodejs",
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - api (API routes)
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico, icon.png, icon.svg, apple-icon.png, apple-icon.svg (favicon files)
     */
    "/((?!api|_next/static|_next/image|favicon.ico|icon.png|icon.svg|apple-icon.png|apple-icon.svg|club-registration/).*)",
  ],
};
