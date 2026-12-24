"use client";

import type { ReactNode } from "react";
import { Box, Container, Skeleton, Stack } from "@mui/material";
import { PageHeader } from "@/components/ui";

export function EquipmentShopPageSkeleton({
  title,
  subtitle,
  backLabel,
  showBeneficiary = true,
  children,
}: {
  title: string;
  subtitle: string;
  backLabel?: string;
  showBeneficiary?: boolean;
  children: ReactNode;
}) {
  return (
    <Container
      maxWidth="lg"
      sx={{ py: { xs: 2, md: 3 } }}
      aria-busy="true"
      aria-live="polite"
    >
      {backLabel ? (
        <Skeleton
          variant="rounded"
          width={128}
          height={44}
          sx={{ mb: 1 }}
          aria-hidden
        />
      ) : null}
      <PageHeader
        eyebrow="Boutique SQY Ping"
        title={title}
        subtitle={subtitle}
        marginBottom={2}
        actions={
          <Stack direction="row" spacing={1} alignItems="center">
            <Skeleton variant="rounded" width={148} height={44} />
            <Skeleton variant="rounded" width={108} height={44} />
            <Skeleton variant="rounded" width={108} height={44} />
          </Stack>
        }
      />
      {showBeneficiary ? (
        <Box sx={{ mb: 2 }}>
          <Skeleton variant="rounded" height={88} />
        </Box>
      ) : null}
      {children}
    </Container>
  );
}
