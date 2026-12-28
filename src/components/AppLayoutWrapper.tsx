"use client";

import { usePathname } from "next/navigation";
import { EquipmentReleaseModeProvider } from "./equipment/EquipmentReleaseModeProvider";
import { Layout } from "./Layout";

// Routes qui ne doivent pas avoir le Layout avec navigation
const AUTH_ROUTES = ["/login", "/signup", "/reset", "/reset-password", "/auth/verify-email"];

export function AppLayoutWrapper({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isAuthRoute = AUTH_ROUTES.some((route) => pathname?.startsWith(route));

  if (isAuthRoute) {
    return <>{children}</>;
  }

  return <EquipmentReleaseModeProvider><Layout>{children}</Layout></EquipmentReleaseModeProvider>;
}

