"use client";

import { useEffect, useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { Box } from "@mui/material";
import {
  EquipmentCartPageSkeleton,
  EquipmentCheckoutPageSkeleton,
  EquipmentGestionPageSkeleton,
  EquipmentOrderDetailPageSkeleton,
  EquipmentOrdersPageSkeleton,
  EquipmentProductDetailPageSkeleton,
  EquipmentStorefrontPageSkeleton,
} from "./EquipmentRouteSkeletons";

function materielPathname(url: string): string | null {
  try {
    const parsed = new URL(url, window.location.origin);
    if (!parsed.pathname.startsWith("/club/materiel")) return null;
    return parsed.pathname;
  } catch {
    return null;
  }
}

export function skeletonForMaterielPath(pathname: string) {
  if (pathname === "/club/materiel") {
    return <EquipmentStorefrontPageSkeleton />;
  }
  if (pathname === "/club/materiel/panier") {
    return <EquipmentCartPageSkeleton />;
  }
  if (pathname === "/club/materiel/commande") {
    return <EquipmentCheckoutPageSkeleton />;
  }
  if (pathname === "/club/materiel/gestion") {
    return <EquipmentGestionPageSkeleton />;
  }
  if (pathname === "/club/materiel/commandes") {
    return <EquipmentOrdersPageSkeleton />;
  }
  if (pathname.startsWith("/club/materiel/commandes/")) {
    return <EquipmentOrderDetailPageSkeleton />;
  }
  if (pathname.startsWith("/club/materiel/")) {
    return <EquipmentProductDetailPageSkeleton />;
  }
  return <EquipmentStorefrontPageSkeleton />;
}

export function EquipmentMaterielTransition({
  children,
}: {
  children: ReactNode;
}) {
  const pathname = usePathname();
  const [pendingPath, setPendingPath] = useState<string | null>(null);

  useEffect(() => {
    const arm = (nextPath: string | null, defer: boolean) => {
      if (!nextPath || nextPath === pathname) return;
      const apply = () => {
        if (window.location.pathname === nextPath) return;
        setPendingPath(nextPath);
      };
      if (defer) {
        queueMicrotask(apply);
        return;
      }
      apply();
    };

    const onNavigate = (event: Event) => {
      const navigateEvent = event as Event & {
        destination?: { url?: string };
      };
      arm(materielPathname(navigateEvent.destination?.url ?? ""), true);
    };

    const onClick = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0) return;
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
        return;
      }
      const target = event.target;
      if (!(target instanceof Element)) return;
      const anchor = target.closest("a");
      if (!anchor || anchor.target === "_blank") return;
      arm(materielPathname(anchor.href), false);
    };

    const navigation = (
      window as Window & {
        navigation?: {
          addEventListener: (
            type: "navigate",
            listener: (event: Event) => void
          ) => void;
          removeEventListener: (
            type: "navigate",
            listener: (event: Event) => void
          ) => void;
        };
      }
    ).navigation;

    navigation?.addEventListener("navigate", onNavigate);
    document.addEventListener("click", onClick, true);
    return () => {
      navigation?.removeEventListener("navigate", onNavigate);
      document.removeEventListener("click", onClick, true);
    };
  }, [pathname]);

  useEffect(() => {
    if (pendingPath && pathname === pendingPath) {
      setPendingPath(null);
    }
  }, [pathname, pendingPath]);

  useEffect(() => {
    if (!pendingPath) return;
    const timer = window.setTimeout(() => setPendingPath(null), 12000);
    return () => window.clearTimeout(timer);
  }, [pendingPath]);

  return (
    <>
      <Box sx={{ display: pendingPath ? "none" : "block" }}>{children}</Box>
      {pendingPath ? skeletonForMaterielPath(pendingPath) : null}
    </>
  );
}
