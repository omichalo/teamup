"use client";

import { useEffect, useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { Box } from "@mui/material";
import {
  InscriptionPageSkeleton,
  MesInscriptionsPageSkeleton,
} from "./AdhesionRouteSkeletons";

function adhesionPathname(url: string): string | null {
  try {
    const parsed = new URL(url, window.location.origin);
    if (
      parsed.pathname === "/club/inscription" ||
      parsed.pathname === "/club/mes-inscriptions"
    ) {
      return parsed.pathname;
    }
    return null;
  } catch {
    return null;
  }
}

export function skeletonForAdhesionPath(pathname: string) {
  if (pathname === "/club/inscription") {
    return <InscriptionPageSkeleton />;
  }
  return <MesInscriptionsPageSkeleton />;
}

export function AdhesionRouteTransition({ children }: { children: ReactNode }) {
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
      arm(adhesionPathname(navigateEvent.destination?.url ?? ""), true);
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
      arm(adhesionPathname(anchor.href), false);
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
      {pendingPath ? skeletonForAdhesionPath(pendingPath) : null}
    </>
  );
}
