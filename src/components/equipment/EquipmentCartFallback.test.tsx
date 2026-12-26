import { useState } from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import type { EquipmentPublicProduct } from "@/lib/equipment/types";
import { defaultVariant } from "@/lib/equipment/variants";
import { fetchEquipmentProducts } from "./equipment-api";
import { EquipmentCartDrawer } from "./EquipmentCartDrawer";
import { EquipmentQuickAddButton } from "./EquipmentQuickAddButton";
import { useEquipmentCart } from "./use-equipment-cart";

jest.mock("./equipment-api", () => ({ fetchEquipmentProducts: jest.fn() }));

const product: EquipmentPublicProduct = {
  id: "buzzer",
  name: "Buzzer",
  category: "accessoires",
  categoryLabel: "Accessoires",
  description: "",
  priceCents: 500,
  publicPriceCents: null,
  variants: [defaultVariant()],
  imagePath: null,
  imagePaths: [],
  imageUrl: null,
  imageUrls: [],
  partner: null,
  tracksStock: true,
  active: true,
  featured: false,
  createdAt: "",
  updatedAt: "",
  stockByVariant: { default: 10 },
  inStock: true,
};

function Shop() {
  const [open, setOpen] = useState(false);
  const { count } = useEquipmentCart();
  return (
    <>
      <EquipmentQuickAddButton product={product} />
      <button onClick={() => setOpen(true)}>Panier ({count})</button>
      <EquipmentCartDrawer open={open} onClose={() => setOpen(false)} />
    </>
  );
}

it("permet d'ajouter, modifier et retirer un article même si localStorage est bloqué", async () => {
  jest.mocked(fetchEquipmentProducts).mockResolvedValue([product]);
  const access = jest.spyOn(window, "localStorage", "get").mockImplementation(() => {
    throw new DOMException("Storage disabled", "SecurityError");
  });
  try {
    render(<Shop />);
    fireEvent.click(screen.getByRole("button", { name: "Ajouter Buzzer au panier" }));
    fireEvent.click(screen.getByRole("button", { name: "Panier (1)" }));
    expect(await screen.findByText("1 article")).toBeVisible();
    expect(await screen.findByRole("link", { name: "Commander" })).toHaveAttribute(
      "href",
      "/club/materiel/panier"
    );
    fireEvent.click(screen.getByRole("button", { name: "Augmenter la quantité" }));
    expect(screen.getByText("2 articles")).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: "Retirer" }));
    expect(screen.getByText(/Votre panier est vide/)).toBeVisible();
  } finally {
    access.mockRestore();
  }
});
