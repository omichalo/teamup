export const ADMIN_TAB_IDS = [
  "sync",
  "users",
  "locations",
  "discord",
] as const;

export type AdminTabId = (typeof ADMIN_TAB_IDS)[number];

export function parseAdminTabParam(
  value: string | null | undefined,
): number {
  if (!value) return 0;
  const index = ADMIN_TAB_IDS.indexOf(value as AdminTabId);
  return index >= 0 ? index : 0;
}

export function adminTabIdFromIndex(index: number): AdminTabId {
  return ADMIN_TAB_IDS[index] ?? ADMIN_TAB_IDS[0];
}
