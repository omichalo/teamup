import { requireEquipmentPage } from "@/lib/equipment/api-auth";
import { connection } from "next/server";
import { EquipmentCartClient } from "@/components/equipment/EquipmentCartClient";
import { pageMetadata } from "@/lib/seo/page-metadata";

export const metadata = pageMetadata("Panier matériel");

export default async function MaterielCartPage() {
  await connection();
  await requireEquipmentPage("sales");
  return <EquipmentCartClient />;
}
