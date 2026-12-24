import { fireEvent, render, screen, within } from "@testing-library/react";
import { EquipmentStockMoveDialog } from "./EquipmentStockMoveDialog";
import { defaultVariant } from "@/lib/equipment/variants";
import type { EquipmentPublicProduct, EquipmentStockRecord } from "@/lib/equipment/types";

jest.mock("./equipment-api", () => ({ saveEquipmentStock: jest.fn() }));

const products: EquipmentPublicProduct[] = [{
  id: "p", name: "Article", category: "accessoires", categoryLabel: "Accessoires",
  description: "", priceCents: 1500, variants: [defaultVariant(), { ...defaultVariant(), id: "other", color: "Rouge" }],
  imagePath: null, imagePaths: [], imageUrl: null, imageUrls: [], partner: null, tracksStock: true,
  active: true, featured: false, createdAt: "", updatedAt: "", stockByVariant: { default: 7, other: 2 }, inStock: true,
}];
const stock: EquipmentStockRecord[] = [
  { sku: "p__default", productId: "p", variantId: "default", available: 10, reserved: 3, updatedAt: "" },
  { sku: "p__other", productId: "p", variantId: "other", available: 6, reserved: 4, updatedAt: "" },
];

it("shows physical inventory rather than sellable quantity on open and variant change", () => {
  render(<EquipmentStockMoveDialog open mode="set" products={products} stock={stock}
    initialProductId="p" initialVariantId="default" initialAvailable={10}
    onClose={jest.fn()} onSaved={jest.fn()} />);
  expect(screen.getByLabelText("Quantité comptée")).toHaveValue("10");
  const variant = screen.getAllByRole("combobox")[1]!;
  fireEvent.mouseDown(variant);
  const items = within(screen.getByRole("listbox")).getAllByRole("option");
  fireEvent.click(items[1]!);
  expect(screen.getByLabelText("Quantité comptée")).toHaveValue("6");
});
