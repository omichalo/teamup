"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { parseEquipmentReleaseMode, type EquipmentReleaseMode } from "@/lib/equipment/release-mode";

const ReleaseModeContext = createContext<EquipmentReleaseMode>("disabled");

export function EquipmentReleaseModeProvider({ children }: { children: ReactNode }) {
  const [mode, setMode] = useState<EquipmentReleaseMode>("disabled");
  const pathname = usePathname();
  useEffect(() => {
    const controller = new AbortController();
    void fetch("/api/shop/equipment/release-mode", {
      cache: "no-store",
      signal: controller.signal,
    }).then(async (response) => {
      if (!response.ok) throw new Error("release mode unavailable");
      const data = await response.json();
      if (!controller.signal.aborted) setMode(parseEquipmentReleaseMode(data.mode));
    }).catch(() => {
      if (!controller.signal.aborted) setMode("disabled");
    });
    return () => controller.abort();
  }, [pathname]);
  return <ReleaseModeContext.Provider value={mode}>{children}</ReleaseModeContext.Provider>;
}

export function useEquipmentReleaseMode() {
  return useContext(ReleaseModeContext);
}
