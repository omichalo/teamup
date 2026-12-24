import { connection } from "next/server";
import { AuthGuard } from "@/components/AuthGuard";
import { EquipmentStorefront } from "@/components/equipment/EquipmentStorefront";
import { EquipmentStorefrontPageSkeleton } from "@/components/equipment/EquipmentRouteSkeletons";
import { EQUIPMENT_SHOP_ROLES } from "@/lib/equipment/access";
import { pageMetadata } from "@/lib/seo/page-metadata";

export const metadata = pageMetadata("Boutique matériel");

export default async function MaterielPage() {
  await connection();
  return (
    <AuthGuard
      allowedRoles={[...EQUIPMENT_SHOP_ROLES]}
      redirectWhenUnauthorized="/login"
      loadingFallback={<EquipmentStorefrontPageSkeleton />}
    >
      <EquipmentStorefront />
    </AuthGuard>
  );
}
