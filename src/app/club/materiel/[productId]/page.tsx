import { AuthGuard } from "@/components/AuthGuard";
import { EquipmentProductDetail } from "@/components/equipment/EquipmentProductDetail";
import { EquipmentProductDetailPageSkeleton } from "@/components/equipment/EquipmentRouteSkeletons";
import { EQUIPMENT_SHOP_ROLES } from "@/lib/equipment/access";
import { pageMetadata } from "@/lib/seo/page-metadata";

export const metadata = pageMetadata("Détail article");

export default async function MaterielProductPage({
  params,
}: {
  params: Promise<{ productId: string }>;
}) {
  const { productId } = await params;
  return (
    <AuthGuard
      allowedRoles={[...EQUIPMENT_SHOP_ROLES]}
      redirectWhenUnauthorized="/login"
      loadingFallback={<EquipmentProductDetailPageSkeleton />}
    >
      <EquipmentProductDetail productId={productId} />
    </AuthGuard>
  );
}
