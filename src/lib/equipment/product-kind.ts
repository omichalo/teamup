import type { EquipmentCategory } from "./types";

/** Default used only when creating a fiche or reading a catalog written before tracksStock. */
export function defaultTracksStock(category: EquipmentCategory): boolean {
  return category !== "services";
}

export function resolveTracksStock(
  value: unknown,
  category: EquipmentCategory
): boolean {
  return typeof value === "boolean" ? value : defaultTracksStock(category);
}
