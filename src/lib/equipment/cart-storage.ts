export type EquipmentCartItem = {
  productId: string;
  variantId: string;
  quantity: number;
};

export const EQUIPMENT_CART_STORAGE_PREFIX = "teamup-equipment-cart:";
export const EQUIPMENT_SHOP_CART_KEY = "shop";
export const EQUIPMENT_CART_EVENT = "teamup-equipment-cart";

export function equipmentCartStorageKey(
  cartKey: string = EQUIPMENT_SHOP_CART_KEY
): string {
  return `${EQUIPMENT_CART_STORAGE_PREFIX}${cartKey}`;
}

function isCartItem(value: unknown): value is EquipmentCartItem {
  if (!value || typeof value !== "object") return false;
  const item = value as Record<string, unknown>;
  return (
    typeof item.productId === "string" &&
    item.productId.length > 0 &&
    typeof item.variantId === "string" &&
    item.variantId.length > 0 &&
    typeof item.quantity === "number" &&
    Number.isFinite(item.quantity) &&
    item.quantity > 0
  );
}

export function parseEquipmentCartItems(raw: string | null): EquipmentCartItem[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isCartItem).map((item) => ({
      productId: item.productId,
      variantId: item.variantId,
      quantity: Math.floor(item.quantity),
    }));
  } catch {
    return [];
  }
}

export function mergeEquipmentCartItems(
  left: EquipmentCartItem[],
  right: EquipmentCartItem[]
): EquipmentCartItem[] {
  const merged = new Map<string, EquipmentCartItem>();
  for (const item of [...left, ...right]) {
    const key = `${item.productId}::${item.variantId}`;
    const existing = merged.get(key);
    merged.set(
      key,
      existing
        ? { ...existing, quantity: existing.quantity + item.quantity }
        : { ...item }
    );
  }
  return [...merged.values()];
}

function listLegacyCartKeys(storage: Storage): string[] {
  const shopKey = equipmentCartStorageKey();
  const keys: string[] = [];
  for (let index = 0; index < storage.length; index += 1) {
    const key = storage.key(index);
    if (
      key &&
      key.startsWith(EQUIPMENT_CART_STORAGE_PREFIX) &&
      key !== shopKey
    ) {
      keys.push(key);
    }
  }
  return keys;
}

function readShopCartSnapshot(storage: Storage) {
  let items = parseEquipmentCartItems(storage.getItem(equipmentCartStorageKey()));
  const legacyKeys = listLegacyCartKeys(storage);
  for (const key of legacyKeys) {
    items = mergeEquipmentCartItems(
      items,
      parseEquipmentCartItems(storage.getItem(key))
    );
  }
  return { items, legacyKeys };
}

function persistLegacyMigration(
  storage: Storage,
  { items, legacyKeys }: ReturnType<typeof readShopCartSnapshot>
) {
  if (legacyKeys.length === 0) return;
  // Ne supprime pas les anciens paniers si l'écriture échoue (quota, etc.).
  writeShopCart(storage, items);
  for (const key of legacyKeys) storage.removeItem(key);
}

/** Fusionne les anciens paniers par destinataire dans le panier boutique unique. */
export function migrateLegacyEquipmentCarts(
  storage: Storage
): EquipmentCartItem[] {
  const snapshot = readShopCartSnapshot(storage);
  persistLegacyMigration(storage, snapshot);
  return snapshot.items;
}

export function writeShopCart(
  storage: Storage,
  items: EquipmentCartItem[]
): void {
  storage.setItem(equipmentCartStorageKey(), JSON.stringify(items));
}

/**
 * Un état partagé par onglet, avec repli en mémoire si le stockage est refusé.
 * Une fois en repli, ne pas relire un panier persistant potentiellement obsolète.
 */
export function createShopCartPersistence(getStorage: () => Storage) {
  let items: EquipmentCartItem[] = [];
  let memoryOnly = false;

  return {
    read(): EquipmentCartItem[] {
      if (!memoryOnly) {
        try {
          const storage = getStorage();
          const snapshot = readShopCartSnapshot(storage);
          items = snapshot.items;
          persistLegacyMigration(storage, snapshot);
        } catch {
          memoryOnly = true;
        }
      }
      return items;
    },
    write(next: EquipmentCartItem[]): void {
      items = next;
      if (!memoryOnly) {
        try {
          writeShopCart(getStorage(), next);
        } catch {
          memoryOnly = true;
        }
      }
    },
  };
}
