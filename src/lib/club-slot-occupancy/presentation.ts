import {
  formatSlotScheduleSummary,
  parseSlotScheduleFromLabel,
} from "@/lib/club-registration-config/slot-schedule";
import type { SlotFillStatus, SlotOccupancySummary } from "./types";

export function slotFillColor(status: SlotFillStatus): "success" | "info" | "warning" | "error" | "default" {
  if (status === "over") return "error";
  if (status === "full") return "warning";
  if (status === "near") return "info";
  if (status === "ok") return "success";
  return "default";
}

/** Ne masquer l'horaire que si le libellé contient déjà exactement le même créneau. */
export function additionalSlotScheduleLabel(
  slot: Pick<SlotOccupancySummary, "label" | "scheduleLabel">
): string | null {
  if (!slot.scheduleLabel) return null;
  const parsed = parseSlotScheduleFromLabel(slot.label);
  return parsed && formatSlotScheduleSummary(parsed) === slot.scheduleLabel
    ? null
    : slot.scheduleLabel;
}
