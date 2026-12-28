"use client";

import { Container, LinearProgress, Stack, Typography } from "@mui/material";
import { PageHeader } from "@/components/ui";
import {
  ADHERENT_CHECKOUT_HANDOFF_SUBTITLE,
  ADHERENT_CHECKOUT_HANDOFF_TITLE,
} from "@/lib/club-registration/payment/bnpl-checkout-copy";
import { MesInscriptionsBodySkeleton } from "./AdhesionRouteSkeletons";

export function AdhesionCheckoutHandoff() {
  return (
    <Container maxWidth="md" sx={{ py: { xs: 3, sm: 5 } }} aria-busy="true">
      <Stack spacing={3} aria-live="polite">
        <PageHeader
          eyebrow="Mon espace"
          title={ADHERENT_CHECKOUT_HANDOFF_TITLE}
          subtitle={ADHERENT_CHECKOUT_HANDOFF_SUBTITLE}
        />
        <LinearProgress aria-label="Ouverture du paiement" />
        <Typography color="text.secondary">
          Vous allez être redirigé vers le paiement sécurisé.
        </Typography>
        <MesInscriptionsBodySkeleton />
      </Stack>
    </Container>
  );
}
