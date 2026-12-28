"use client";

import { useCallback, useEffect, useMemo } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  equipmentGestionTabsForRole,
  parseEquipmentGestionTabParam,
  shouldRewriteEquipmentGestionTab,
  type EquipmentGestionTabId,
} from "@/lib/equipment/gestion-tabs";

export function useEquipmentGestionTab(params: {
  staff: boolean;
  canPay: boolean;
}): {
  tabs: EquipmentGestionTabId[];
  tab: EquipmentGestionTabId;
  setTab: (next: EquipmentGestionTabId) => void;
} {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const tabs = useMemo(
    () =>
      equipmentGestionTabsForRole({
        staff: params.staff,
        canPay: params.canPay,
      }),
    [params.canPay, params.staff]
  );
  const tab = parseEquipmentGestionTabParam(searchParams.get("onglet"), tabs);

  const setTab = useCallback(
    (next: EquipmentGestionTabId) => {
      const nextParams = new URLSearchParams(searchParams.toString());
      if (next === tabs[0]) {
        nextParams.delete("onglet");
      } else {
        nextParams.set("onglet", next);
      }
      const query = nextParams.toString();
      router.replace(query ? `${pathname}?${query}` : pathname, {
        scroll: false,
      });
    },
    [pathname, router, searchParams, tabs]
  );

  useEffect(() => {
    const requested = searchParams.get("onglet");
    if (
      !shouldRewriteEquipmentGestionTab({
        allowed: tabs,
        requested,
        resolved: tab,
      })
    ) {
      return;
    }
    setTab(tab);
  }, [searchParams, setTab, tab, tabs]);

  return { tabs, tab, setTab };
}
