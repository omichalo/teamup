"use client";

import { Skeleton, Stack } from "@mui/material";

function QueueCardSkeleton({ height = 168 }: { height?: number }) {
  return (
    <Stack
      spacing={1}
      sx={{
        p: 2,
        minHeight: height,
        border: 1,
        borderColor: "divider",
        borderRadius: 2,
        bgcolor: "background.paper",
      }}
    >
      <Skeleton width="38%" />
      <Skeleton width="72%" />
      <Skeleton width="54%" />
      <Stack direction="row" spacing={1}>
        <Skeleton variant="rounded" width={96} height={24} />
        <Skeleton variant="rounded" width={80} height={24} />
      </Stack>
      <Skeleton variant="rounded" width={180} height={44} />
    </Stack>
  );
}

export function EquipmentQueuePanelSkeleton() {
  return (
    <Stack spacing={1.5} aria-busy="true">
      <Skeleton variant="rounded" height={120} />
      <QueueCardSkeleton />
      <QueueCardSkeleton />
    </Stack>
  );
}

export function EquipmentHandoffPanelSkeleton() {
  return (
    <Stack spacing={1.5} aria-busy="true">
      <Skeleton variant="rounded" height={88} />
      <QueueCardSkeleton height={148} />
      <QueueCardSkeleton height={148} />
    </Stack>
  );
}

export function EquipmentCatalogPanelSkeleton() {
  return (
    <Stack spacing={1.5} aria-busy="true">
      {Array.from({ length: 4 }, (_, index) => (
        <Stack
          key={index}
          direction="row"
          spacing={1.5}
          alignItems="center"
          sx={{
            p: 1.5,
            minHeight: 88,
            border: 1,
            borderColor: "divider",
            borderRadius: 2,
            bgcolor: "background.paper",
          }}
        >
          <Skeleton variant="rounded" width={72} height={72} />
          <Stack spacing={0.75} sx={{ flex: 1 }}>
            <Skeleton width="45%" />
            <Skeleton width="30%" />
            <Skeleton width="55%" />
          </Stack>
        </Stack>
      ))}
    </Stack>
  );
}

export function EquipmentStockPanelSkeleton() {
  return (
    <Stack spacing={1.5} aria-busy="true">
      <Skeleton variant="rounded" height={148} />
      {Array.from({ length: 4 }, (_, index) => (
        <Stack
          key={index}
          direction="row"
          spacing={1.5}
          alignItems="center"
          sx={{
            p: 1.5,
            minHeight: 80,
            border: 1,
            borderColor: "divider",
            borderRadius: 2,
            bgcolor: "background.paper",
          }}
        >
          <Skeleton variant="rounded" width={64} height={64} />
          <Stack spacing={0.75} sx={{ flex: 1 }}>
            <Skeleton width="40%" />
            <Skeleton width="28%" />
          </Stack>
          <Skeleton variant="rounded" width={88} height={36} />
        </Stack>
      ))}
    </Stack>
  );
}

export function EquipmentSupplierPanelSkeleton() {
  return (
    <Stack spacing={2} aria-busy="true">
      <Skeleton variant="rounded" width={240} height={44} />
      <Skeleton variant="rounded" height={160} />
      <Skeleton variant="rounded" height={120} />
    </Stack>
  );
}

export function EquipmentUnpaidPanelSkeleton() {
  return (
    <Stack spacing={1.5} aria-busy="true">
      <QueueCardSkeleton height={140} />
      <QueueCardSkeleton height={140} />
    </Stack>
  );
}
