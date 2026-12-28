"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { parseEquipmentReleaseMode, type EquipmentReleaseMode } from "@/lib/equipment/release-mode";

type ReleaseState =
  | { status: "loading" | "unavailable"; mode: "disabled" }
  | { status: "ready"; mode: EquipmentReleaseMode };

const initialState: ReleaseState = { status: "loading", mode: "disabled" };
const ReleaseModeContext = createContext<ReleaseState>(initialState);

export function EquipmentReleaseModeProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<ReleaseState>(initialState);
  const pathname = usePathname();
  useEffect(() => {
    const controller = new AbortController();
    void fetch("/api/shop/equipment/release-mode", {
      cache: "no-store",
      signal: controller.signal,
    }).then(async (response) => {
      if (!response.ok) throw new Error("release mode unavailable");
      const data = await response.json();
      if (!controller.signal.aborted) {
        setState({ status: "ready", mode: parseEquipmentReleaseMode(data.mode) });
      }
    }).catch(() => {
      if (!controller.signal.aborted) setState({ status: "unavailable", mode: "disabled" });
    });
    return () => controller.abort();
  }, [pathname]);
  return <ReleaseModeContext.Provider value={state}>{children}</ReleaseModeContext.Provider>;
}

export function useEquipmentReleaseState() {
  return useContext(ReleaseModeContext);
}

/** Fail closed until the mode is known. Server gates remain authoritative. */
export function useEquipmentReleaseMode() {
  return useEquipmentReleaseState().mode;
}
