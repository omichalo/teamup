import { requireEquipmentPage } from "@/lib/equipment/api-auth";

export default async function MaterielCheckoutLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  await requireEquipmentPage("sales");
  return children;
}
