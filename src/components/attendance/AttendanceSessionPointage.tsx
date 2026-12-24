"use client";

import { Alert, Stack } from "@mui/material";
import type { AttendanceRosterPerson, AttendanceSessionPayload } from "@/lib/attendance/types";
import type { EquipmentAttendanceHandover } from "@/lib/equipment/attendance-handover";
import { AttendanceRoster } from "./AttendanceRoster";
import { AttendanceSessionDockSpacer } from "./AttendanceSessionDock";

export function AttendanceSessionPointage({
  session,
  loading,
  cancelled,
  filter,
  onFilterChange,
  busyKeys,
  onToggle,
  onRemoveFromSlot,
  equipmentOrders,
  equipmentBusyOrderId,
  onEquipmentDelivered,
}: {
  session: AttendanceSessionPayload | null;
  loading: boolean;
  cancelled: boolean;
  filter: string;
  onFilterChange: (value: string) => void;
  busyKeys: ReadonlySet<string>;
  onToggle: (person: AttendanceRosterPerson) => void;
  onRemoveFromSlot?: ((person: AttendanceRosterPerson) => void) | undefined;
  equipmentOrders: EquipmentAttendanceHandover[];
  equipmentBusyOrderId: string | null;
  onEquipmentDelivered?: ((orderId: string) => void) | undefined;
}) {
  return (
    <Stack spacing={3}>
      {loading && !session ? (
        <Alert severity="info">Chargement de la liste…</Alert>
      ) : null}
      <AttendanceRoster
        title="Inscrits"
        people={session?.roster ?? []}
        filter={filter}
        onFilterChange={onFilterChange}
        busyKeys={busyKeys}
        disabled={cancelled}
        onToggle={onToggle}
        onRemoveFromSlot={onRemoveFromSlot}
        emptyLabel="Aucun inscrit sur ce créneau."
        equipmentOrders={equipmentOrders}
        equipmentBusyOrderId={equipmentBusyOrderId}
        onEquipmentDelivered={onEquipmentDelivered}
      />
      <AttendanceRoster
        title="Hors créneau / essais"
        people={session?.extras ?? []}
        filter=""
        busyKeys={busyKeys}
        disabled={cancelled}
        onToggle={onToggle}
        emptyLabel="Aucun visiteur pour cette séance."
        equipmentOrders={equipmentOrders}
        equipmentBusyOrderId={equipmentBusyOrderId}
        onEquipmentDelivered={onEquipmentDelivered}
      />
      {!cancelled ? <AttendanceSessionDockSpacer /> : null}
    </Stack>
  );
}
