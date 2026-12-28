"use client";

import { useCallback, useEffect, useState } from "react";
import {
  countEquipmentPreparationOrders,
  countEquipmentReadyOrders,
  countEquipmentSupplierQueue,
  countEquipmentUnpaidOrders,
} from "@/lib/equipment/gestion-queues";
import type { EquipmentGestionTabId } from "@/lib/equipment/gestion-tabs";
import { fetchEquipmentOrders, fetchSupplierBoard } from "./equipment-api";

export type EquipmentGestionCounts = Partial<
  Record<EquipmentGestionTabId, number>
>;

export function useEquipmentGestionCounts(params: {
  staff: boolean;
  canPay: boolean;
  enabled: boolean;
}): { counts: EquipmentGestionCounts; reloadCounts: () => Promise<void> } {
  const [counts, setCounts] = useState<EquipmentGestionCounts>({});

  const reloadCounts = useCallback(async () => {
    if (!params.enabled) {
      setCounts({});
      return;
    }
    const next: EquipmentGestionCounts = {};
    if (params.staff) {
      const [orders, board] = await Promise.all([
        fetchEquipmentOrders("manage"),
        fetchSupplierBoard(),
      ]);
      next.preparation = countEquipmentPreparationOrders(orders);
      next.remise = countEquipmentReadyOrders(orders);
      next.fournisseur = countEquipmentSupplierQueue({
        toOrderCount: board.toOrder.length,
        otherToOrderCount: board.otherToOrder.length,
        openLotCount: board.supplierOrders.filter(
          (lot) => lot.status === "draft" || lot.status === "ordered"
        ).length,
      });
      if (params.canPay) next.impayes = countEquipmentUnpaidOrders(orders);
    } else if (params.canPay) {
      const orders = await fetchEquipmentOrders("manage");
      next.impayes = countEquipmentUnpaidOrders(orders);
    }
    setCounts(next);
  }, [params.canPay, params.enabled, params.staff]);

  useEffect(() => {
    void reloadCounts().catch(() => {
      setCounts({});
    });
  }, [reloadCounts]);

  return { counts, reloadCounts };
}
