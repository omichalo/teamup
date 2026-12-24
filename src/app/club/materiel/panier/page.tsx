import { connection } from "next/server";
import { AuthGuard } from "@/components/AuthGuard";
import { EquipmentCartClient } from "@/components/equipment/EquipmentCartClient";
import { EquipmentCartPageSkeleton } from "@/components/equipment/EquipmentRouteSkeletons";
import { EQUIPMENT_SHOP_ROLES } from "@/lib/equipment/access";
import { pageMetadata } from "@/lib/seo/page-metadata";

export const metadata = pageMetadata("Panier matériel");

export default async function MaterielCartPage() {
  await connection();
  return (
    <AuthGuard
      allowedRoles={[...EQUIPMENT_SHOP_ROLES]}
      redirectWhenUnauthorized="/login"
      loadingFallback={<EquipmentCartPageSkeleton />}
    >
      <EquipmentCartClient />
    </AuthGuard>
  );
}
