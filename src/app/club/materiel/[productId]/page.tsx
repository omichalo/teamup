import { publicEquipmentCatalogResponse, requireEquipmentPage } from "@/lib/equipment/api-auth";
import { EquipmentProductDetail } from "@/components/equipment/EquipmentProductDetail";
import { getFirestoreAdmin } from "@/lib/firebase-admin";
import { isShopVisibleProduct } from "@/lib/equipment/shop-catalog";
import { getEquipmentProduct } from "@/lib/equipment/store-products";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ productId: string }>;
}) {
  const { productId } = await params;
  if (await publicEquipmentCatalogResponse()) return { title: "Article matériel" };
  try {
    const product = await getEquipmentProduct(getFirestoreAdmin(), productId);
    if (product && isShopVisibleProduct(product) && product.name.trim()) {
      return { title: product.name };
    }
  } catch {
    // Titre de repli si le catalogue est indisponible.
  }
  return { title: "Article matériel" };
}

export default async function MaterielProductPage({
  params,
}: {
  params: Promise<{ productId: string }>;
}) {
  const { productId } = await params;
  await requireEquipmentPage("catalog");
  return <EquipmentProductDetail productId={productId} />;
}
