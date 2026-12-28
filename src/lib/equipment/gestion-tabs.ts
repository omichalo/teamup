export const EQUIPMENT_GESTION_TAB_IDS = [
  "preparation",
  "fournisseur",
  "remise",
  "impayes",
  "catalogue",
  "stock",
] as const;

export type EquipmentGestionTabId = (typeof EQUIPMENT_GESTION_TAB_IDS)[number];

export const EQUIPMENT_GESTION_TAB_LABELS: Record<EquipmentGestionTabId, string> =
  {
    preparation: "À préparer",
    fournisseur: "À commander",
    remise: "À remettre",
    impayes: "Impayés",
    catalogue: "Catalogue",
    stock: "Stock",
  };

export function equipmentGestionTabsForRole(params: {
  staff: boolean;
  canPay: boolean;
}): EquipmentGestionTabId[] {
  const tabs: EquipmentGestionTabId[] = [];
  if (params.staff) {
    tabs.push("preparation", "fournisseur", "remise");
  }
  if (params.canPay) tabs.push("impayes");
  if (params.staff) tabs.push("catalogue", "stock");
  return tabs;
}

export function parseEquipmentGestionTabParam(
  value: string | null | undefined,
  allowed: readonly EquipmentGestionTabId[]
): EquipmentGestionTabId {
  const fallback = allowed[0] ?? "preparation";
  if (!value) return fallback;
  return allowed.includes(value as EquipmentGestionTabId)
    ? (value as EquipmentGestionTabId)
    : fallback;
}

export function shouldRewriteEquipmentGestionTab(params: {
  allowed: readonly EquipmentGestionTabId[];
  requested: string | null;
  resolved: EquipmentGestionTabId;
}): boolean {
  if (params.allowed.length === 0) return false;
  if (!params.requested) return false;
  return params.requested !== params.resolved;
}

export function equipmentGestionHref(tab: EquipmentGestionTabId): string {
  return `/club/materiel/gestion?onglet=${tab}`;
}
