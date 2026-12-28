import { requireEquipmentPage } from "@/lib/equipment/api-auth";

export default async function MaterielCatalogLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  await requireEquipmentPage("catalog");
  return children;
}
