import { fireEvent, render, screen, within } from "@testing-library/react";
import type { SlotOccupancySummary } from "@/lib/club-slot-occupancy/types";
import { SlotOccupancyRow } from "./SlotOccupancyRow";

const slot: SlotOccupancySummary = {
  slotId: "voisins-mar-jeunes",
  label: "Mardi / 17h00 – 18h30 / Jeunes Loisirs",
  siteId: "voisins",
  siteLabel: "Voisins-le-Bretonneux",
  weekday: 2,
  startMinutes: 1020,
  endMinutes: 1110,
  scheduleLabel: "Mardi 17h00–18h30",
  enrolledCount: 31,
  capacity: 28,
  rate: 31 / 28,
  status: "over",
  enabled: true,
  enrollmentsClosed: true,
};

describe("SlotOccupancyRow", () => {
  it("garde les deux statuts et le compteur, sans répéter l'horaire", () => {
    const onOpen = jest.fn();
    render(
      <SlotOccupancyRow
        slot={slot}
        onOpen={onOpen}
        canManageEnrollments={false}
        enrollmentsBusy={false}
        onToggleEnrollments={jest.fn()}
      />
    );

    expect(screen.getByText("Inscriptions fermées")).toBeInTheDocument();
    expect(screen.getByText("Surcharge")).toBeInTheDocument();
    expect(screen.getByText("31 / 28")).toBeInTheDocument();
    expect(screen.queryByText(slot.scheduleLabel!)).not.toBeInTheDocument();
    expect(screen.getByRole("progressbar")).toHaveClass("MuiLinearProgress-colorError");
    expect(screen.getByRole("progressbar")).toHaveAttribute("aria-valuenow", "100");
    fireEvent.click(screen.getByRole("button", { name: /Voir les inscrits/ }));
    expect(onOpen).toHaveBeenCalledWith(slot);
    expect(screen.queryByRole("button", { name: "Réouvrir les adhésions" })).not.toBeInTheDocument();
  });

  it("conserve l'horaire distinct et la confirmation de réouverture", () => {
    const onOpen = jest.fn();
    const onToggle = jest.fn();
    render(
      <SlotOccupancyRow
        slot={{ ...slot, label: "Jeunes Loisirs" }}
        onOpen={onOpen}
        canManageEnrollments
        enrollmentsBusy={false}
        onToggleEnrollments={onToggle}
      />
    );

    expect(screen.getByText(slot.scheduleLabel!)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Réouvrir les adhésions" }));
    const dialog = screen.getByRole("dialog");
    expect(onToggle).not.toHaveBeenCalled();
    expect(onOpen).not.toHaveBeenCalled();
    fireEvent.click(within(dialog).getByRole("button", { name: "Annuler" }));
    expect(onToggle).not.toHaveBeenCalled();
  });
});
