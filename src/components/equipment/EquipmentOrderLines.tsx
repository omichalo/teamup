"use client";

import { Divider, Stack, Typography } from "@mui/material";
import { formatCentsAsEuros } from "@/lib/pricing/format";
import type { EquipmentOrder } from "@/lib/equipment/types";

export function EquipmentOrderLines({ order }: { order: EquipmentOrder }) {
  return (
    <Stack spacing={1.25}>
      <Stack spacing={1} divider={<Divider flexItem />}>
        {order.lines.map((line) => (
          <Stack
            key={line.id}
            direction={{ xs: "column", sm: "row" }}
            justifyContent="space-between"
            spacing={0.5}
          >
            <Stack spacing={0.15} sx={{ minWidth: 0 }}>
              <Typography fontWeight={700} sx={{ wordBreak: "break-word" }}>
                {line.quantity} × {line.name}
              </Typography>
              {line.variantLabel ? (
                <Typography variant="body2" color="text.secondary">
                  {line.variantLabel}
                </Typography>
              ) : null}
            </Stack>
            <Typography fontWeight={700} color="primary">
              {formatCentsAsEuros(line.unitPriceCents * line.quantity)}
            </Typography>
          </Stack>
        ))}
      </Stack>
      <Stack
        direction="row"
        justifyContent="space-between"
        alignItems="baseline"
        sx={{ pt: 0.5 }}
      >
        <Typography fontWeight={800}>Total</Typography>
        <Typography variant="h6" fontWeight={800} color="primary">
          {formatCentsAsEuros(order.totalCents)}
        </Typography>
      </Stack>
    </Stack>
  );
}
