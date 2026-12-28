import { requireEquipmentPage } from "@/lib/equipment/api-auth";
import { connection } from "next/server";
import { AuthGuard } from "@/components/AuthGuard";
import { EquipmentCheckoutClient } from "@/components/equipment/EquipmentCheckoutClient";
import { EquipmentCheckoutPageSkeleton } from "@/components/equipment/EquipmentRouteSkeletons";
import { EQUIPMENT_SHOP_ROLES } from "@/lib/equipment/access";
import { pageMetadata } from "@/lib/seo/page-metadata";

export const metadata = pageMetadata("Commande matériel");

export default async function MaterielCheckoutPage() {
  await connection();
  await requireEquipmentPage("sales");
  return (
    <AuthGuard
      allowedRoles={[...EQUIPMENT_SHOP_ROLES]}
      redirectWhenUnauthorized="/login"
      loadingFallback={<EquipmentCheckoutPageSkeleton />}
    >
      <EquipmentCheckoutClient />
    </AuthGuard>
  );
}
