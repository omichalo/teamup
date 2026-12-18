"use client";

import { useCallback, useEffect, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  adminTabIdFromIndex,
  parseAdminTabParam,
} from "@/lib/admin/admin-tabs";

/**
 * Onglet admin synchronisé avec `?tab=` (sync | users | locations | discord).
 */
export function useAdminTabQuery(): {
  tabValue: number;
  setTabValue: (next: number) => void;
} {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const [tabValue, setTabValueState] = useState(() =>
    parseAdminTabParam(searchParams.get("tab")),
  );

  useEffect(() => {
    setTabValueState(parseAdminTabParam(searchParams.get("tab")));
  }, [searchParams]);

  const setTabValue = useCallback(
    (next: number) => {
      setTabValueState(next);
      const params = new URLSearchParams(searchParams.toString());
      const tabId = adminTabIdFromIndex(next);
      if (tabId === "sync") {
        params.delete("tab");
      } else {
        params.set("tab", tabId);
      }
      const query = params.toString();
      router.replace(query ? `${pathname}?${query}` : pathname, {
        scroll: false,
      });
    },
    [pathname, router, searchParams],
  );

  return { tabValue, setTabValue };
}
