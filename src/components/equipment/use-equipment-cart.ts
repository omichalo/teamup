"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  EQUIPMENT_CART_EVENT,
  type EquipmentCartItem,
  mergeEquipmentCartItems,
  createShopCartPersistence,
} from "@/lib/equipment/cart-storage";
import type { EquipmentActingBeneficiary } from "@/lib/equipment/acting-beneficiary";

export type { EquipmentCartItem };

// Tous les composants (badge, catalogue, tiroir et paiement) partagent ce panier.
const cartPersistence = createShopCartPersistence(() => window.localStorage);

function readCart(): EquipmentCartItem[] {
  if (typeof window === "undefined") return [];
  return cartPersistence.read();
}

function persistCart(items: EquipmentCartItem[]) {
  cartPersistence.write(items);
  window.dispatchEvent(new Event(EQUIPMENT_CART_EVENT));
}

export function useEquipmentCart() {
  const [items, setItems] = useState<EquipmentCartItem[]>([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const sync = () => {
      setItems(readCart());
      setReady(true);
    };
    sync();
    window.addEventListener(EQUIPMENT_CART_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(EQUIPMENT_CART_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  const count = useMemo(
    () => items.reduce((sum, item) => sum + item.quantity, 0),
    [items]
  );

  const addItem = useCallback((item: EquipmentCartItem) => {
    persistCart(mergeEquipmentCartItems(readCart(), [item]));
  }, []);

  const setQuantity = useCallback(
    (productId: string, variantId: string, quantity: number) => {
      const next = readCart()
        .map((entry) =>
          entry.productId === productId && entry.variantId === variantId
            ? { ...entry, quantity }
            : entry
        )
        .filter((entry) => entry.quantity > 0);
      persistCart(next);
    },
    []
  );

  const clear = useCallback(() => persistCart([]), []);

  return { items, count, ready, addItem, setQuantity, clear };
}

export type { EquipmentActingBeneficiary };
export {
  clearActingBeneficiary,
  readActingBeneficiary,
  writeActingBeneficiary,
} from "@/lib/equipment/acting-beneficiary";
