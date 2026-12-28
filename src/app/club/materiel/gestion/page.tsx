import { requireEquipmentPage } from "@/lib/equipment/api-auth";
import { Suspense } from "react";
import { connection } from "next/server";
import { AuthGuard } from "@/components/AuthGuard";
import { EquipmentGestionClient } from "@/components/equipment/EquipmentGestionClient";
import { EquipmentGestionPageSkeleton } from "@/components/equipment/EquipmentRouteSkeletons";
import { EQUIPMENT_BACKOFFICE_ROLES } from "@/lib/equipment/access";
import { pageMetadata } from "@/lib/seo/page-metadata";

export const metadata = pageMetadata("Gestion matériel");

export default async function MaterielGestionPage() {
  await connection();
  await requireEquipmentPage("catalog");
  return (
    <AuthGuard
      allowedRoles={[...EQUIPMENT_BACKOFFICE_ROLES]}
      redirectWhenUnauthorized="/login"
      loadingFallback={<EquipmentGestionPageSkeleton />}
    >
      <Suspense fallback={<EquipmentGestionPageSkeleton />}>
        <EquipmentGestionClient />
      </Suspense>
    </AuthGuard>
  );
}
