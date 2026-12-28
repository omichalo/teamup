import { requireEquipmentPage } from "@/lib/equipment/api-auth";
import { Suspense } from "react";
import { AuthGuard } from "@/components/AuthGuard";
import { EquipmentOrderDetailClient } from "@/components/equipment/EquipmentOrderDetailClient";
import { EquipmentOrderDetailPageSkeleton } from "@/components/equipment/EquipmentRouteSkeletons";
import { EQUIPMENT_SHOP_ROLES } from "@/lib/equipment/access";
import { pageMetadata } from "@/lib/seo/page-metadata";

export const metadata = pageMetadata("Suivi commande matériel");

export default async function MaterielOrderPage({
  params,
}: {
  params: Promise<{ orderId: string }>;
}) {
  await requireEquipmentPage("sales");
  const { orderId } = await params;
  return (
    <AuthGuard
      allowedRoles={[...EQUIPMENT_SHOP_ROLES]}
      redirectWhenUnauthorized="/login"
      loadingFallback={<EquipmentOrderDetailPageSkeleton />}
    >
      <Suspense fallback={<EquipmentOrderDetailPageSkeleton />}>
        <EquipmentOrderDetailClient orderId={orderId} />
      </Suspense>
    </AuthGuard>
  );
}
