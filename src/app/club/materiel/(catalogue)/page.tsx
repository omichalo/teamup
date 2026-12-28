import { connection } from "next/server";
import { EquipmentStorefront } from "@/components/equipment/EquipmentStorefront";
import { pageMetadata } from "@/lib/seo/page-metadata";

export const metadata = pageMetadata("Boutique matériel");

export default async function MaterielPage() {
  await connection();
  return <EquipmentStorefront />;
}
