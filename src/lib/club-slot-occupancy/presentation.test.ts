import { additionalSlotScheduleLabel, slotFillColor } from "./presentation";
import type { SlotFillStatus } from "./types";

describe("additionalSlotScheduleLabel", () => {
  const label = "Lundi / 17h00 – 18h30 / Jeunes Loisirs";

  it("masque uniquement un horaire déjà présent à l'identique dans le libellé", () => {
    expect(additionalSlotScheduleLabel({ label, scheduleLabel: "Lundi 17h00–18h30" })).toBeNull();
    expect(additionalSlotScheduleLabel({
      label: "LUNDI / 17h00-18h30 / Jeunes Loisirs",
      scheduleLabel: "Lundi 17h00–18h30",
    })).toBeNull();
  });

  it("conserve un horaire différent, implicite ou autrement absent du libellé", () => {
    expect(additionalSlotScheduleLabel({ label, scheduleLabel: "Lundi 17h30–19h00" }))
      .toBe("Lundi 17h30–19h00");
    expect(additionalSlotScheduleLabel({
      label: "Jeunes Loisirs",
      scheduleLabel: "Lundi 17h00–18h30",
    })).toBe("Lundi 17h00–18h30");
    expect(additionalSlotScheduleLabel({ label, scheduleLabel: null })).toBeNull();
  });
});

describe("slotFillColor", () => {
  it.each<[SlotFillStatus, string]>([
    ["ok", "success"],
    ["near", "info"],
    ["full", "warning"],
    ["over", "error"],
    ["unset", "default"],
  ])("associe %s à %s pour le badge et la barre", (status, color) => {
    expect(slotFillColor(status)).toBe(color);
  });
});
