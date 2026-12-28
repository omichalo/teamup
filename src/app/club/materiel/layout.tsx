import { EquipmentMaterielTransition } from "@/components/equipment/EquipmentMaterielTransition";

export default function MaterielLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <EquipmentMaterielTransition>{children}</EquipmentMaterielTransition>;
}
