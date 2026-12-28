"use client";

import { Box, Button, IconButton, Stack, Typography } from "@mui/material";
import PersonRemoveOutlined from "@mui/icons-material/PersonRemoveOutlined";
import type { AttendanceRosterPerson } from "@/lib/attendance/types";
import type { EquipmentAttendanceHandover as EquipmentAttendanceHandoverItem } from "@/lib/equipment/attendance-handover";
import { AttendanceAlertChips } from "./AttendanceAlertChips";
import { AttendanceEquipmentHandover } from "./AttendanceEquipmentHandover";

type Props = {
  person: AttendanceRosterPerson;
  busy: boolean;
  disabled?: boolean;
  onToggle: () => void;
  onRemoveFromSlot?: (() => void) | undefined;
  equipmentOrders?: EquipmentAttendanceHandoverItem[];
  equipmentBusyOrderId?: string | null;
  onEquipmentDelivered?: ((orderId: string) => void) | undefined;
};

export function AttendancePlayerCard({
  person,
  busy,
  disabled = false,
  onToggle,
  onRemoveFromSlot,
  equipmentOrders = [],
  equipmentBusyOrderId = null,
  onEquipmentDelivered,
}: Props) {
  const canRemove =
    person.kind === "enrolled" && Boolean(person.registrationId) && onRemoveFromSlot;

  return (
    <Box
      sx={{
        display: "flex",
        flexDirection: "column",
        gap: 1.25,
        p: 1.5,
        border: 1,
        borderColor: person.present ? "success.main" : "divider",
        bgcolor: person.present ? "rgba(34, 139, 75, 0.10)" : "background.paper",
        borderRadius: 2,
        minHeight: 72,
        opacity: busy && !disabled ? 0.75 : 1,
        transition: "opacity 120ms ease",
      }}
    >
      <Box
        sx={{
          display: "flex",
          alignItems: "center",
          gap: 1.5,
        }}
      >
        <Stack spacing={0.75} sx={{ flex: 1, minWidth: 0 }}>
          <Typography variant="h6" component="p" sx={{ fontSize: "1.15rem", lineHeight: 1.2 }}>
            {person.displayName}
            {person.age != null ? (
              <Typography component="span" color="text.secondary" sx={{ ml: 1, fontSize: "0.95rem" }}>
                {person.age} ans
              </Typography>
            ) : null}
          </Typography>
          <AttendanceAlertChips
            alerts={person.alerts}
            {...(person.registrationId
              ? { registrationId: person.registrationId }
              : {})}
          />
        </Stack>
        {canRemove ? (
          <IconButton
            aria-label={`Retirer ${person.displayName} du créneau`}
            onClick={onRemoveFromSlot}
            disabled={busy || disabled}
            color="default"
            sx={{ minWidth: 48, minHeight: 48 }}
          >
            <PersonRemoveOutlined />
          </IconButton>
        ) : null}
        <Button
          variant={person.present ? "contained" : "outlined"}
          color={person.present ? "success" : "primary"}
          onClick={onToggle}
          disabled={busy || disabled}
          sx={{ minHeight: 56, minWidth: 120, fontWeight: 700 }}
        >
          {person.present ? "Présent" : "Pointer"}
        </Button>
      </Box>
      {onEquipmentDelivered ? (
        <AttendanceEquipmentHandover
          orders={equipmentOrders}
          busyOrderId={equipmentBusyOrderId}
          disabled={disabled}
          onDelivered={onEquipmentDelivered}
        />
      ) : null}
    </Box>
  );
}
