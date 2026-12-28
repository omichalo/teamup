"use client";

import { Stack, TextField, Typography } from "@mui/material";
import type { AttendanceRosterPerson } from "@/lib/attendance/types";
import {
  handoversForRegistration,
  type EquipmentAttendanceHandover,
} from "@/lib/equipment/attendance-handover";
import { AttendancePlayerCard } from "./AttendancePlayerCard";

type Props = {
  title: string;
  people: AttendanceRosterPerson[];
  filter: string;
  onFilterChange?: (value: string) => void;
  busyKeys: ReadonlySet<string>;
  disabled?: boolean;
  onToggle: (person: AttendanceRosterPerson) => void;
  onRemoveFromSlot?: ((person: AttendanceRosterPerson) => void) | undefined;
  emptyLabel: string;
  equipmentOrders?: EquipmentAttendanceHandover[];
  equipmentBusyOrderId?: string | null;
  onEquipmentDelivered?: ((orderId: string) => void) | undefined;
};

export function AttendanceRoster({
  title,
  people,
  filter,
  onFilterChange,
  busyKeys,
  disabled = false,
  onToggle,
  onRemoveFromSlot,
  emptyLabel,
  equipmentOrders = [],
  equipmentBusyOrderId = null,
  onEquipmentDelivered,
}: Props) {
  const needle = filter.trim().toLowerCase();
  const visible = needle
    ? people.filter((person) => person.displayName.toLowerCase().includes(needle))
    : people;

  return (
    <Stack spacing={1.25}>
      <Typography variant="h6">{title}</Typography>
      {onFilterChange ? (
        <TextField
          value={filter}
          onChange={(e) => onFilterChange(e.target.value)}
          placeholder="Filtrer la liste…"
          size="medium"
          fullWidth
          disabled={disabled}
          inputProps={{ "aria-label": "Filtrer les inscrits" }}
        />
      ) : null}
      {visible.length === 0 ? (
        <Typography color="text.secondary">{emptyLabel}</Typography>
      ) : (
        visible.map((person) => (
          <AttendancePlayerCard
            key={person.personKey}
            person={person}
            busy={disabled || busyKeys.has(person.personKey)}
            disabled={disabled}
            onToggle={() => onToggle(person)}
            onRemoveFromSlot={
              onRemoveFromSlot && person.kind === "enrolled"
                ? () => onRemoveFromSlot(person)
                : undefined
            }
            equipmentOrders={handoversForRegistration(
              equipmentOrders,
              person.registrationId
            )}
            equipmentBusyOrderId={equipmentBusyOrderId}
            onEquipmentDelivered={onEquipmentDelivered}
          />
        ))
      )}
    </Stack>
  );
}
