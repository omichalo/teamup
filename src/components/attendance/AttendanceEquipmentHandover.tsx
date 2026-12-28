"use client";

import { Button, Chip, Stack, Typography } from "@mui/material";
import type { EquipmentAttendanceHandover } from "@/lib/equipment/attendance-handover";

export function AttendanceEquipmentHandover({
  orders,
  busyOrderId,
  disabled,
  onDelivered,
}: {
  orders: EquipmentAttendanceHandover[];
  busyOrderId: string | null;
  disabled?: boolean;
  onDelivered: (orderId: string) => void;
}) {
  if (orders.length === 0) return null;
  return (
    <Stack spacing={1} sx={{ width: "100%" }}>
      {orders.map((order) => (
        <Stack
          key={order.orderId}
          spacing={0.75}
          sx={{
            p: 1,
            borderRadius: 1.5,
            border: 1,
            borderColor: "rgba(241, 134, 31, 0.35)",
            bgcolor: "rgba(241, 134, 31, 0.10)",
          }}
        >
          <Stack direction="row" spacing={1} useFlexGap flexWrap="wrap">
            <Chip size="small" color="warning" label="Matériel à remettre" />
            {order.unpaid ? (
              <Chip size="small" color="warning" variant="outlined" label="À régler" />
            ) : null}
          </Stack>
          <Typography variant="body2">{order.summary}</Typography>
          <Button
            variant="contained"
            color="warning"
            disabled={disabled || busyOrderId === order.orderId}
            onClick={() => onDelivered(order.orderId)}
            sx={{ minHeight: 44, alignSelf: { xs: "stretch", sm: "flex-start" } }}
          >
            Matériel remis
          </Button>
        </Stack>
      ))}
    </Stack>
  );
}
