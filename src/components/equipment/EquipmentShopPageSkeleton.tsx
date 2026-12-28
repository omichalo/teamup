"use client";

import type { ReactNode } from "react";
import {
  Box,
  Container,
  Skeleton,
  Stack,
  useMediaQuery,
  useTheme,
} from "@mui/material";
import { PageHeader } from "@/components/ui";

export function EquipmentShopPageSkeleton({
  title,
  subtitle,
  backLabel,
  showBeneficiary = false,
  children,
}: {
  title: string;
  subtitle: string;
  backLabel?: string;
  showBeneficiary?: boolean;
  children: ReactNode;
}) {
  const theme = useTheme();
  const compactHeader = useMediaQuery(theme.breakpoints.down("sm"));
  const labeledCart = useMediaQuery(theme.breakpoints.up("sm"));

  return (
    <Container
      maxWidth="lg"
      sx={{ py: { xs: 1.5, md: 3 } }}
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
        subtitle={compactHeader ? undefined : subtitle}
        marginBottom={compactHeader ? 1.5 : 2}
        actions={
          <Stack direction="row" spacing={1} alignItems="center">
            <Skeleton
              variant="rounded"
              width={148}
              height={44}
              sx={{ display: { xs: "none", sm: "block" } }}
            />
            {labeledCart ? (
              <Skeleton variant="rounded" width={108} height={44} />
            ) : (
              <Skeleton variant="rounded" width={44} height={44} />
            )}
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
