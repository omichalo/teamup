"use client";

import { Box, Card, CardContent, Container, Skeleton, Stack } from "@mui/material";
import { PageHeader } from "@/components/ui";

function DossierCardSkeleton() {
  return (
    <Card variant="outlined">
      <CardContent>
        <Stack
          direction={{ xs: "column", sm: "row" }}
          justifyContent="space-between"
          spacing={2}
        >
          <Stack spacing={1} sx={{ flex: 1, minWidth: 0 }}>
            <Skeleton width="55%" height={28} />
            <Skeleton width="40%" />
            <Skeleton width="28%" />
          </Stack>
          <Stack spacing={1} alignItems={{ xs: "stretch", sm: "flex-end" }}>
            <Skeleton variant="rounded" width={96} height={24} />
            <Skeleton variant="rounded" width={140} height={36} />
          </Stack>
        </Stack>
      </CardContent>
    </Card>
  );
}

export function MesInscriptionsBodySkeleton() {
  return (
    <Stack spacing={2} aria-busy="true" aria-live="polite">
      <DossierCardSkeleton />
      <DossierCardSkeleton />
    </Stack>
  );
}

export function MesInscriptionsPageSkeleton() {
  return (
    <Container maxWidth="md" sx={{ py: { xs: 3, sm: 5 } }} aria-busy="true">
      <Stack spacing={3}>
        <PageHeader
          eyebrow="Mon espace"
          title="Mes dossiers"
          subtitle="Retrouvez l’historique de vos demandes au club et leur statut."
          actions={<Skeleton variant="rounded" width={180} height={40} />}
        />
        <MesInscriptionsBodySkeleton />
      </Stack>
    </Container>
  );
}

export function InscriptionPageSkeleton() {
  return (
    <Container maxWidth="lg" sx={{ py: { xs: 3, sm: 5 } }} aria-busy="true">
      <Stack spacing={3}>
        <Stack spacing={1}>
          <Skeleton width={160} height={18} />
          <Skeleton width={280} height={40} />
          <Skeleton width="70%" height={22} />
        </Stack>
        <Box
          sx={{
            border: 1,
            borderColor: "divider",
            borderRadius: 2,
            bgcolor: "background.paper",
            p: 2,
          }}
        >
          <Stack spacing={2}>
            <Skeleton variant="rounded" height={12} />
            <Stack direction="row" spacing={1} justifyContent="space-between">
              {Array.from({ length: 5 }, (_, index) => (
                <Skeleton key={index} variant="circular" width={32} height={32} />
              ))}
            </Stack>
            <Skeleton variant="rounded" height={48} />
            <Skeleton variant="rounded" height={48} />
            <Skeleton variant="rounded" height={48} />
            <Skeleton variant="rounded" height={48} />
            <Stack direction="row" justifyContent="flex-end" spacing={1}>
              <Skeleton variant="rounded" width={120} height={40} />
              <Skeleton variant="rounded" width={140} height={40} />
            </Stack>
          </Stack>
        </Box>
      </Stack>
    </Container>
  );
}
