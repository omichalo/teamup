"use client";

import { Box, Container, Skeleton, Stack } from "@mui/material";

export function EquipmentProductGridSkeleton() {
  return (
    <Box
      sx={{
        display: "grid",
        columnGap: { xs: "12px", sm: "16px", md: "20px" },
        rowGap: { xs: "22px", sm: "26px", md: "28px" },
        gridTemplateColumns: {
          xs: "repeat(2, minmax(0, 1fr))",
          sm: "repeat(3, minmax(0, 1fr))",
          lg: "repeat(4, minmax(0, 1fr))",
        },
      }}
    >
      {Array.from({ length: 8 }, (_, index) => (
        <Box key={index}>
          <Skeleton
            variant="rounded"
            sx={{
              aspectRatio: "1 / 1",
              height: "auto",
              borderRadius: "12px",
              bgcolor: "#e4e7f2",
            }}
          />
          <Stack spacing={0.5} sx={{ pt: 1 }}>
            <Skeleton width="80%" />
            <Skeleton width="40%" />
            <Skeleton width="50%" />
          </Stack>
        </Box>
      ))}
    </Box>
  );
}

export function EquipmentStorefrontCatalogSkeleton() {
  return (
    <Stack spacing={{ xs: 1.5, sm: 2 }} aria-busy="true">
      <Box
        sx={{
          display: "grid",
          gap: 1.25,
          gridTemplateColumns: {
            xs: "repeat(4, minmax(0, 1fr))",
            md: "repeat(7, minmax(0, 1fr))",
          },
        }}
      >
        {Array.from({ length: 7 }, (_, index) => (
          <Skeleton
            key={index}
            variant="rounded"
            sx={{
              height: { xs: 112, sm: 128 },
              minWidth: 0,
              borderRadius: "12px",
              bgcolor: "#e4e7f2",
            }}
          />
        ))}
      </Box>
      <Skeleton variant="rounded" sx={{ height: 48 }} />
      <Stack direction="row" spacing={1}>
        <Skeleton variant="rounded" width={132} height={44} />
        <Skeleton variant="rounded" width={88} height={44} />
        <Skeleton variant="rounded" width={112} height={44} />
      </Stack>
      <Skeleton width={160} height={32} />
      <EquipmentProductGridSkeleton />
    </Stack>
  );
}

export function EquipmentStorefrontBodySkeleton() {
  return (
    <Stack spacing={{ xs: 2, sm: 2.5 }} aria-busy="true">
      <Skeleton
        variant="rounded"
        sx={{ height: { xs: 248, sm: 292, md: 328 } }}
      />
      <EquipmentStorefrontCatalogSkeleton />
    </Stack>
  );
}

export function EquipmentStorefrontPageSkeleton() {
  return (
    <Container
      maxWidth="lg"
      sx={{ py: { xs: 1.5, md: 3 } }}
      aria-busy="true"
      aria-live="polite"
    >
      <Box sx={{ mb: 1.5, display: "flex", justifyContent: "flex-end" }}>
        <Skeleton variant="rounded" width={44} height={44} />
      </Box>
      <EquipmentStorefrontBodySkeleton />
    </Container>
  );
}
