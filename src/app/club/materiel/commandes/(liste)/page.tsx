import { requireEquipmentPage } from "@/lib/equipment/api-auth";
import { connection } from "next/server";
import { AuthGuard } from "@/components/AuthGuard";
import { EquipmentOrdersClient } from "@/components/equipment/EquipmentOrdersClient";
import { EquipmentOrdersPageSkeleton } from "@/components/equipment/EquipmentRouteSkeletons";
import { EQUIPMENT_SHOP_ROLES } from "@/lib/equipment/access";
import { pageMetadata } from "@/lib/seo/page-metadata";

export const metadata = pageMetadata("Mes commandes matériel");

export default async function MaterielOrdersPage() {
  await connection();
  await requireEquipmentPage("sales");
  return (
    <AuthGuard
      allowedRoles={[...EQUIPMENT_SHOP_ROLES]}
      redirectWhenUnauthorized="/login"
      loadingFallback={<EquipmentOrdersPageSkeleton />}
    >
      <EquipmentOrdersClient />
    </AuthGuard>
  );
}
