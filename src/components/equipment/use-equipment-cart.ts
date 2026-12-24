"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { EquipmentActingBeneficiary } from "@/lib/equipment/acting-beneficiary";

export type EquipmentCartItem = {
  productId: string;
  variantId: string;
  quantity: number;
};

const EVENT = "teamup-equipment-cart";

function storageKey(beneficiaryKey: string): string {
  return `teamup-equipment-cart:${beneficiaryKey}`;
}

function readCart(beneficiaryKey: string): EquipmentCartItem[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(storageKey(beneficiaryKey));
    if (!raw) return [];
    const parsed = JSON.parse(raw) as EquipmentCartItem[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeCart(beneficiaryKey: string, items: EquipmentCartItem[]) {
  window.localStorage.setItem(storageKey(beneficiaryKey), JSON.stringify(items));
  window.dispatchEvent(new Event(EVENT));
}

export function useEquipmentCart(beneficiaryKey: string) {
  const [items, setItems] = useState<EquipmentCartItem[]>([]);

  useEffect(() => {
    const sync = () => setItems(readCart(beneficiaryKey));
    sync();
    window.addEventListener(EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, [beneficiaryKey]);

  const count = useMemo(
    () => items.reduce((sum, item) => sum + item.quantity, 0),
    [items]
  );

  const addItem = useCallback(
    (item: EquipmentCartItem) => {
      const current = readCart(beneficiaryKey);
      const existing = current.find(
        (entry) =>
          entry.productId === item.productId && entry.variantId === item.variantId
      );
      const next = existing
        ? current.map((entry) =>
            entry === existing
              ? { ...entry, quantity: entry.quantity + item.quantity }
              : entry
          )
        : [...current, item];
      writeCart(beneficiaryKey, next);
    },
    [beneficiaryKey]
  );

  const setQuantity = useCallback(
    (productId: string, variantId: string, quantity: number) => {
      const next = readCart(beneficiaryKey)
        .map((entry) =>
          entry.productId === productId && entry.variantId === variantId
            ? { ...entry, quantity }
            : entry
        )
        .filter((entry) => entry.quantity > 0);
      writeCart(beneficiaryKey, next);
    },
    [beneficiaryKey]
  );

  const clear = useCallback(() => writeCart(beneficiaryKey, []), [beneficiaryKey]);

  return { items, count, addItem, setQuantity, clear };
}

export type { EquipmentActingBeneficiary };
export {
  clearActingBeneficiary,
  readActingBeneficiary,
  writeActingBeneficiary,
} from "@/lib/equipment/acting-beneficiary";

export function beneficiaryCartKey(
  acting: EquipmentActingBeneficiary | null
): string {
  return acting?.registrationId ? `member:${acting.registrationId}` : "self";
}
