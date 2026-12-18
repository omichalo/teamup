import type { LayoutNavigationItem } from "@/components/layout-navigation";

/** Breakpoint : nav horizontale à partir de md, drawer en dessous (tablette portrait). */
export const NAV_DESKTOP_BREAKPOINT = "md" as const;

function pathnameMatchesHref(pathname: string, href: string): boolean {
  return pathname === href || pathname.startsWith(`${href}/`);
}

/**
 * Active si le pathname correspond à href, en privilégiant le href le plus
 * spécifique parmi `allHrefs` (évite le double highlight compositions /
 * notes-de-frais).
 */
export function isNavItemActive(
  pathname: string | null,
  href: string,
  allHrefs: readonly string[] = [],
): boolean {
  if (!pathname) return false;
  if (!pathnameMatchesHref(pathname, href)) return false;
  if (allHrefs.length === 0) {
    return true;
  }
  const bestMatch = allHrefs
    .filter((candidate) => pathnameMatchesHref(pathname, candidate))
    .sort((a, b) => b.length - a.length)[0];
  return bestMatch === href;
}

export function isNavGroupActive(
  pathname: string | null,
  items: LayoutNavigationItem[],
  allHrefs: readonly string[] = [],
): boolean {
  const hrefs =
    allHrefs.length > 0 ? allHrefs : items.map((item) => item.href);
  return items.some((item) => isNavItemActive(pathname, item.href, hrefs));
}

export const layoutNavButtonSx = {
  textTransform: "none",
  px: 1.25,
  minWidth: "auto",
  whiteSpace: "nowrap",
  borderRadius: 1.5,
  "& .MuiButton-startIcon": { marginRight: 0.5 },
  "& .MuiButton-endIcon": { marginLeft: 0.25 },
} as const;

export function layoutNavButtonStateSx(active: boolean) {
  return {
    fontWeight: active ? 700 : 500,
    backgroundColor: active ? "rgba(255,255,255,0.12)" : "transparent",
    "&:hover": {
      backgroundColor: "rgba(255,255,255,0.16)",
    },
  };
}

export function resolveLayoutHomeHref(options: {
  isPlayerLike: boolean;
}): string {
  if (options.isPlayerLike) {
    return "/joueur";
  }
  return "/";
}

export function collectNavigationHrefs(
  primary: LayoutNavigationItem[],
  groups: Array<{ items: LayoutNavigationItem[] }>,
  accountItems: LayoutNavigationItem[] = [],
): string[] {
  return [
    ...primary.map((item) => item.href),
    ...groups.flatMap((group) => group.items.map((item) => item.href)),
    ...accountItems.map((item) => item.href),
  ];
}
