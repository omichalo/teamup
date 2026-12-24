"use client";

import { Container } from "@mui/material";
import { ClubRegistrationWizard } from "@/components/club-registration/ClubRegistrationWizard";
import { InscriptionPageSkeleton } from "@/components/club-registration/AdhesionRouteSkeletons";
import { useAuth } from "@/hooks/useAuth";
import { isClubRegistrationManager } from "@/lib/club-registration/registration-access";
import { canBypassSlotEnrollmentClose } from "@/lib/club-registration-config/slot-enrollments";

/**
 * Formulaire d'inscription au club (parcours hybride).
 *
 * Utilisable en mode anonyme (brouillon local) ainsi qu'en mode connecté.
 * La connexion devient obligatoire au moment de l'envoi du dossier.
 */
export function ClubInscriptionPageClient() {
  const { user, loading } = useAuth();

  if (loading) {
    return <InscriptionPageSkeleton />;
  }

  return (
    <Container maxWidth="lg" sx={{ py: { xs: 3, sm: 5 } }}>
      <ClubRegistrationWizard
        accountEmail={user?.email ?? null}
        isRegistrationManager={
          user?.role != null && isClubRegistrationManager(user.role)
        }
        canSelectClosedSlots={canBypassSlotEnrollmentClose(user?.role)}
      />
    </Container>
  );
}
