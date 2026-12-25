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

/** Fusionne les anciens paniers par destinataire dans le panier boutique unique. */
export function migrateLegacyEquipmentCarts(
  storage: Storage
): EquipmentCartItem[] {
  const shopKey = equipmentCartStorageKey();
  let items = parseEquipmentCartItems(storage.getItem(shopKey));
  const legacyKeys = listLegacyCartKeys(storage);
  if (legacyKeys.length === 0) return items;
  for (const key of legacyKeys) {
    items = mergeEquipmentCartItems(
      items,
      parseEquipmentCartItems(storage.getItem(key))
    );
    storage.removeItem(key);
  }
  storage.setItem(shopKey, JSON.stringify(items));
  return items;
}

export function readShopCart(storage: Storage): EquipmentCartItem[] {
  return migrateLegacyEquipmentCarts(storage);
}

export function writeShopCart(
  storage: Storage,
  items: EquipmentCartItem[]
): void {
  storage.setItem(equipmentCartStorageKey(), JSON.stringify(items));
}
