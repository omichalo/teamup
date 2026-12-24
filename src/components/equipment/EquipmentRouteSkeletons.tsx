"use client";

import { Box, Container, Skeleton, Stack } from "@mui/material";
import { PageHeader } from "@/components/ui";
import { EquipmentShopPageSkeleton } from "./EquipmentShopPageSkeleton";

export function EquipmentProductGridSkeleton() {
  return (
    <Box
      sx={{
        display: "grid",
        gap: { xs: 1.5, sm: 2 },
        gridTemplateColumns: {
          xs: "repeat(2, minmax(0, 1fr))",
          sm: "repeat(3, minmax(0, 1fr))",
          lg: "repeat(4, minmax(0, 1fr))",
        },
      }}
    >
      {Array.from({ length: 8 }, (_, index) => (
        <Box
          key={index}
          sx={{
            border: 1,
            borderColor: "divider",
            borderRadius: 2,
            overflow: "hidden",
            bgcolor: "background.paper",
          }}
        >
          <Skeleton
            variant="rectangular"
            sx={{ height: { xs: 140, sm: 176, md: 196 } }}
          />
          <Stack spacing={1} sx={{ p: 1.5 }}>
            <Skeleton width="40%" />
            <Skeleton width="80%" />
            <Skeleton width="35%" />
          </Stack>
        </Box>
      ))}
    </Box>
  );
}

export function EquipmentStorefrontBodySkeleton() {
  return (
    <Stack spacing={2} aria-busy="true">
      <Skeleton variant="rounded" height={96} />
      <Skeleton variant="rounded" height={148} />
      <EquipmentProductGridSkeleton />
    </Stack>
  );
}

export function EquipmentStorefrontPageSkeleton() {
  return (
    <EquipmentShopPageSkeleton
      title="Boutique matériel"
      subtitle="Le matériel du club, au tarif adhérent. Vous le retirez au gymnase dès qu’il est prêt."
    >
      <EquipmentStorefrontBodySkeleton />
    </EquipmentShopPageSkeleton>
  );
}

export function EquipmentProductDetailBodySkeleton() {
  return (
    <Box
      aria-busy="true"
      sx={{
        display: "grid",
        gap: { xs: 2, md: 3 },
        gridTemplateColumns: {
          xs: "1fr",
          sm: "minmax(0, 1.1fr) minmax(0, 0.9fr)",
        },
        alignItems: "start",
      }}
    >
      <Stack spacing={1.5}>
        <Skeleton
          variant="rounded"
          sx={{ height: { xs: 240, sm: 300, md: 360 } }}
        />
        <Stack direction="row" spacing={1}>
          {Array.from({ length: 4 }, (_, index) => (
            <Skeleton key={index} variant="rounded" width={72} height={72} />
          ))}
        </Stack>
      </Stack>
      <Stack
        spacing={2}
        sx={{
          border: 1,
          borderColor: "divider",
          borderRadius: 2,
          p: 2,
          bgcolor: "background.paper",
        }}
      >
        <Skeleton width="30%" />
        <Skeleton width="45%" height={40} />
        <Skeleton width="70%" />
        <Stack direction="row" spacing={1}>
          <Skeleton variant="rounded" width={88} height={44} />
          <Skeleton variant="rounded" width={72} height={44} />
          <Skeleton variant="rounded" width={104} height={44} />
        </Stack>
        <Skeleton width="55%" />
        <Skeleton width="90%" />
        <Skeleton width="80%" />
        <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5}>
          <Skeleton variant="rounded" width={132} height={48} />
          <Skeleton variant="rounded" height={48} sx={{ flex: 1 }} />
        </Stack>
      </Stack>
    </Box>
  );
}

export function EquipmentProductDetailPageSkeleton() {
  return (
    <EquipmentShopPageSkeleton
      title="Article"
      subtitle="Choisissez la variante, puis ajoutez l’article au panier."
      backLabel="Boutique"
    >
      <EquipmentProductDetailBodySkeleton />
    </EquipmentShopPageSkeleton>
  );
}

export function EquipmentCartBodySkeleton() {
  return (
    <Box
      aria-busy="true"
      sx={{
        display: "grid",
        gap: 2,
        gridTemplateColumns: {
          xs: "1fr",
          md: "minmax(0, 1.4fr) minmax(280px, 0.8fr)",
        },
        alignItems: "start",
      }}
    >
      <Stack spacing={1.5}>
        {Array.from({ length: 2 }, (_, index) => (
          <Stack
            key={index}
            direction="row"
            spacing={1.5}
            sx={{
              p: 1.75,
              border: 1,
              borderColor: "divider",
              borderRadius: 2,
              bgcolor: "background.paper",
            }}
          >
            <Skeleton variant="rounded" width={80} height={80} />
            <Stack spacing={0.75} sx={{ flex: 1 }}>
              <Skeleton width="60%" />
              <Skeleton width="35%" />
              <Skeleton width="25%" />
            </Stack>
          </Stack>
        ))}
      </Stack>
      <Stack
        spacing={1.5}
        sx={{
          p: 2,
          border: 1,
          borderColor: "divider",
          borderRadius: 2,
          bgcolor: "background.paper",
        }}
      >
        <Skeleton width="50%" />
        <Skeleton width="100%" />
        <Skeleton width="70%" />
        <Skeleton variant="rounded" height={56} />
        <Skeleton variant="rounded" height={48} />
        <Skeleton variant="rounded" height={48} />
      </Stack>
    </Box>
  );
}

export function EquipmentCartPageSkeleton() {
  return (
    <EquipmentShopPageSkeleton
      title="Panier"
      subtitle="Vérifiez vos articles, choisissez le gymnase, puis validez."
      backLabel="Boutique"
    >
      <EquipmentCartBodySkeleton />
    </EquipmentShopPageSkeleton>
  );
}

export function EquipmentOrdersBodySkeleton() {
  return (
    <Stack spacing={1.5} aria-busy="true">
      {Array.from({ length: 3 }, (_, index) => (
        <Stack
          key={index}
          spacing={0.75}
          sx={{
            p: 2,
            minHeight: 108,
            border: 1,
            borderColor: "divider",
            borderRadius: 2,
            bgcolor: "background.paper",
          }}
        >
          <Skeleton width="42%" />
          <Skeleton width="70%" />
          <Skeleton width="50%" />
          <Stack direction="row" spacing={1}>
            <Skeleton variant="rounded" width={88} height={24} />
            <Skeleton variant="rounded" width={72} height={24} />
          </Stack>
        </Stack>
      ))}
    </Stack>
  );
}

export function EquipmentOrdersPageSkeleton() {
  return (
    <EquipmentShopPageSkeleton
      title="Mes commandes"
      subtitle="Suivez la préparation, le retrait et le règlement de votre matériel."
      backLabel="Boutique"
      showBeneficiary={false}
    >
      <EquipmentOrdersBodySkeleton />
    </EquipmentShopPageSkeleton>
  );
}

export function EquipmentOrderDetailBodySkeleton() {
  return (
    <Stack spacing={2} aria-busy="true">
      <Stack
        spacing={2}
        sx={{
          p: 2,
          border: 1,
          borderColor: "divider",
          borderRadius: 2,
          bgcolor: "background.paper",
        }}
      >
        <Skeleton width="28%" />
        <Skeleton width="55%" />
        <Stack direction="row" spacing={1}>
          <Skeleton variant="rounded" width={72} height={24} />
          <Skeleton variant="rounded" width={80} height={24} />
        </Stack>
        <Skeleton variant="rounded" height={48} />
        <Skeleton variant="rounded" height={72} />
      </Stack>
      <Stack
        spacing={1.5}
        sx={{
          p: 2,
          border: 1,
          borderColor: "divider",
          borderRadius: 2,
          bgcolor: "background.paper",
        }}
      >
        <Skeleton width="24%" />
        <Stack direction="row" spacing={1.5}>
          <Skeleton variant="rounded" width={72} height={72} />
          <Stack spacing={0.75} sx={{ flex: 1 }}>
            <Skeleton width="55%" />
            <Skeleton width="30%" />
            <Skeleton width="20%" />
          </Stack>
        </Stack>
        <Skeleton variant="rounded" width={180} height={48} />
      </Stack>
    </Stack>
  );
}

export function EquipmentOrderDetailPageSkeleton() {
  return (
    <EquipmentShopPageSkeleton
      title="Commande"
      subtitle="Détail de votre commande matériel."
      backLabel="Mes commandes"
      showBeneficiary={false}
    >
      <EquipmentOrderDetailBodySkeleton />
    </EquipmentShopPageSkeleton>
  );
}

export function EquipmentGestionPageSkeleton() {
  return (
    <Container
      maxWidth="lg"
      sx={{ py: { xs: 2, md: 3 } }}
      aria-busy="true"
      aria-live="polite"
    >
      <Skeleton variant="rounded" width={112} height={44} sx={{ mb: 1 }} />
      <PageHeader
        eyebrow="Matériel SQY Ping"
        title="Gestion matériel"
        subtitle="Préparation, commandes fournisseur, remise et suivi des règlements."
        marginBottom={2}
        actions={<Skeleton variant="rounded" width={148} height={44} />}
      />
      <Skeleton variant="rounded" height={56} sx={{ mb: 2 }} />
      <Skeleton variant="rounded" height={120} sx={{ mb: 1.5 }} />
      <Stack spacing={1.5}>
        <Skeleton variant="rounded" height={168} />
        <Skeleton variant="rounded" height={168} />
      </Stack>
    </Container>
  );
}
