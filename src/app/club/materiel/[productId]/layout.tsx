import { requireEquipmentPage } from "@/lib/equipment/api-auth";

export default async function MaterielProductLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  await requireEquipmentPage("catalog");
  return children;
}
