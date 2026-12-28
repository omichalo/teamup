import { act, render, screen, waitFor } from "@testing-library/react";
import { EquipmentReleaseModeProvider, useEquipmentReleaseMode } from "./EquipmentReleaseModeProvider";
import { EquipmentReleaseNotice } from "./EquipmentReleaseNotice";

function PurchaseControl() {
  return <button disabled={useEquipmentReleaseMode() !== "open"}>Commander</button>;
}

const originalFetch = global.fetch;
describe("état de disponibilité de la boutique", () => {
  afterEach(() => { global.fetch = originalFetch; });
  function mount() {
    render(<EquipmentReleaseModeProvider><EquipmentReleaseNotice /><PurchaseControl /></EquipmentReleaseModeProvider>);
  }

  test("mode open : aucun faux aperçu pendant le chargement, vente fermée jusqu'à la confirmation", async () => {
    let resolve!: (response: Response) => void;
    global.fetch = jest.fn(() => new Promise<Response>((r) => { resolve = r; }));
    mount();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(screen.getByRole("button")).toBeDisabled();
    await act(async () => resolve({ ok: true, json: async () => ({ mode: "open" }) } as Response));
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(screen.getByRole("button")).toBeEnabled();
  });

  test.each([
    ["preparation", "Aperçu de la boutique"],
    ["disabled", "Boutique temporairement indisponible"],
    ["invalid", "Boutique temporairement indisponible"],
  ])("mode %s : notice exacte et vente fermée", async (mode, notice) => {
    global.fetch = jest.fn().mockResolvedValue({ ok: true, json: async () => ({ mode }) });
    mount();
    expect(await screen.findByRole("alert")).toHaveTextContent(notice);
    expect(screen.getByRole("button")).toBeDisabled();
  });

  test("réseau indisponible : fermeture de sécurité sans faux aperçu", async () => {
    global.fetch = jest.fn().mockRejectedValue(new Error("network"));
    mount();
    await waitFor(() => expect(screen.getByRole("alert")).toHaveTextContent("Boutique temporairement indisponible"));
    expect(screen.getByRole("button")).toBeDisabled();
  });
});
