import { type Firestore } from "firebase-admin/firestore";
import {
  defaultEquipmentCategories,
  equipmentCategoryIdFromLabel,
} from "./categories";
import { EQUIPMENT_CATEGORIES_COLLECTION } from "./collections";
import { listEquipmentProducts } from "./store-products";
import type {
  EquipmentCategoryRecord,
  EquipmentPartnerMatch,
  EquipmentVariantProfile,
} from "./types";

function asIso(value: unknown): string {
  return typeof value === "string" ? value : new Date().toISOString();
}

export function serializeCategory(
  id: string,
  data: Record<string, unknown>
): EquipmentCategoryRecord {
  const variantProfile = data.variantProfile;
  const partnerMatch = data.partnerMatch;
  return {
    id,
    label: typeof data.label === "string" && data.label.trim() ? data.label : id,
    sortOrder: typeof data.sortOrder === "number" ? data.sortOrder : 100,
    variantProfile:
      variantProfile === "rubber" ||
      variantProfile === "blade" ||
      variantProfile === "textile"
        ? variantProfile
        : "simple",
    tracksStockDefault: data.tracksStockDefault !== false,
    partnerMatch:
      partnerMatch === "bois" ||
      partnerMatch === "revetements" ||
      partnerMatch === "raquettes"
        ? partnerMatch
        : null,
    archived: data.archived === true,
    createdAt: asIso(data.createdAt),
    updatedAt: asIso(data.updatedAt),
  };
}

export async function ensureDefaultEquipmentCategories(
  db: Firestore
): Promise<void> {
  const now = new Date().toISOString();
  const missing: ReturnType<typeof defaultEquipmentCategories> = [];
  for (const category of defaultEquipmentCategories(now)) {
    const snap = await db
      .collection(EQUIPMENT_CATEGORIES_COLLECTION)
      .doc(category.id)
      .get();
    if (!snap.exists) missing.push(category);
  }
  if (missing.length === 0) return;
  const batch = db.batch();
  for (const category of missing) {
    batch.set(
      db.collection(EQUIPMENT_CATEGORIES_COLLECTION).doc(category.id),
      category
    );
  }
  await batch.commit();
}

export async function listEquipmentCategories(
  db: Firestore,
  options?: { includeArchived?: boolean }
): Promise<EquipmentCategoryRecord[]> {
  await ensureDefaultEquipmentCategories(db);
  const snap = await db.collection(EQUIPMENT_CATEGORIES_COLLECTION).get();
  return snap.docs
    .map((doc) => serializeCategory(doc.id, doc.data() as Record<string, unknown>))
    .filter((category) => options?.includeArchived || !category.archived)
    .sort((left, right) => {
      if (left.sortOrder !== right.sortOrder) {
        return left.sortOrder - right.sortOrder;
      }
      return left.label.localeCompare(right.label, "fr");
    });
}

export async function getEquipmentCategory(
  db: Firestore,
  id: string
): Promise<EquipmentCategoryRecord | null> {
  await ensureDefaultEquipmentCategories(db);
  const snap = await db.collection(EQUIPMENT_CATEGORIES_COLLECTION).doc(id).get();
  if (!snap.exists) return null;
  return serializeCategory(snap.id, (snap.data() ?? {}) as Record<string, unknown>);
}

export async function upsertEquipmentCategory(
  db: Firestore,
  input: {
    label: string;
    variantProfile: EquipmentVariantProfile;
    tracksStockDefault: boolean;
    partnerMatch: EquipmentPartnerMatch | null;
    archived?: boolean | undefined;
    sortOrder?: number | undefined;
    id?: string | undefined;
  }
): Promise<EquipmentCategoryRecord> {
  await ensureDefaultEquipmentCategories(db);
  const id = input.id ?? equipmentCategoryIdFromLabel(input.label);
  if (!id) throw new Error("Nom de rayon invalide");
  const ref = db.collection(EQUIPMENT_CATEGORIES_COLLECTION).doc(id);
  const existing = await ref.get();
  if (!input.id && existing.exists) {
    throw new Error("Un rayon porte déjà ce nom");
  }
  if (input.archived) {
    const products = await listEquipmentProducts(db, { includeInactive: true });
    if (products.some((product) => product.category === id)) {
      throw new Error("Déplacez d’abord les articles de ce rayon");
    }
  }
  const now = new Date().toISOString();
  const current = existing.exists
    ? serializeCategory(id, (existing.data() ?? {}) as Record<string, unknown>)
    : null;
  const next: EquipmentCategoryRecord = {
    id,
    label: input.label,
    sortOrder: input.sortOrder ?? current?.sortOrder ?? 100,
    variantProfile: input.variantProfile,
    tracksStockDefault: input.tracksStockDefault,
    partnerMatch: input.partnerMatch,
    archived: input.archived ?? current?.archived ?? false,
    createdAt: current?.createdAt ?? now,
    updatedAt: now,
  };
  await ref.set(next);
  return next;
}
