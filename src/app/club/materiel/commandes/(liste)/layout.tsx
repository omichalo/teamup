import { requireEquipmentPage } from "@/lib/equipment/api-auth";

export default async function MaterielOrdersLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  await requireEquipmentPage("sales");
  return children;
}
