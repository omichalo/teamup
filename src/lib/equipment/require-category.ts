import type { Firestore } from "firebase-admin/firestore";
import { getEquipmentCategory } from "./store-categories";
import type { EquipmentCategoryRecord } from "./types";

export async function requireActiveEquipmentCategory(
  db: Firestore,
  categoryId: string
): Promise<EquipmentCategoryRecord> {
  const category = await getEquipmentCategory(db, categoryId);
  if (!category || category.archived) {
    throw new Error("Choisissez un rayon du catalogue");
  }
  return category;
}
