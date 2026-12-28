import { Suspense } from "react";
import { connection } from "next/server";
import { MesInscriptionsClient } from "@/components/club-registration/MesInscriptionsClient";
import { MesInscriptionsPageSkeleton } from "@/components/club-registration/AdhesionRouteSkeletons";
import { AuthGuard } from "@/components/AuthGuard";
import { ALL_USER_ROLES } from "@/lib/auth/roles";

import { pageMetadata } from "@/lib/seo/page-metadata";

export const metadata = pageMetadata("Mes dossiers");

/**
 * Liste des dossiers d'inscription du soumettant connecté.
 *
 * Accessible à tout compte authentifié — la création d'un dossier
 * étant publique (parcours hybride), la liste personnelle l'est
 * mécaniquement à tout compte authentifié.
 */
export default async function MesInscriptionsPage() {
  await connection();
  return (
    <AuthGuard
      allowedRoles={[...ALL_USER_ROLES]}
      loadingFallback={<MesInscriptionsPageSkeleton />}
    >
      <Suspense fallback={<MesInscriptionsPageSkeleton />}>
        <MesInscriptionsClient />
      </Suspense>
    </AuthGuard>
  );
}
