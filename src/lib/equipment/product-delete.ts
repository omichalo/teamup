import type { Firestore } from "firebase-admin/firestore";
import { getStorageBucketAdmin } from "@/lib/firebase-admin";
import {
  EQUIPMENT_PRODUCTS_COLLECTION,
  EQUIPMENT_STOCK_COLLECTION,
} from "./collections";
import { equipmentProductDeleteBlock } from "./product-guards";
import { listEquipmentOrders } from "./store-orders";
import { getEquipmentProduct } from "./store-products";
import { listStockRecords } from "./store-stock";
import { listEquipmentSupplierOrders } from "./store-supplier";

async function deleteProductImages(productId: string): Promise<void> {
  const bucket = getStorageBucketAdmin();
  const [files] = await bucket.getFiles({
    prefix: `equipment-products/${productId}/`,
  });
  await Promise.all(
    files.map((file) => file.delete({ ignoreNotFound: true }))
  );
}

export async function deleteEquipmentProduct(
  db: Firestore,
  productId: string
): Promise<void> {
  const product = await getEquipmentProduct(db, productId);
  if (!product) {
    throw new Error("Article introuvable");
  }
  const [orders, supplierOrders, stock] = await Promise.all([
    listEquipmentOrders(db),
    listEquipmentSupplierOrders(db),
    listStockRecords(db),
  ]);
  const blocked = equipmentProductDeleteBlock({
    productId,
    orders,
    supplierOrders,
    stock,
  });
  if (blocked) {
    throw new Error(blocked);
  }

  const stockDocs = await db
    .collection(EQUIPMENT_STOCK_COLLECTION)
    .where("productId", "==", productId)
    .get();
  const batch = db.batch();
  for (const doc of stockDocs.docs) {
    batch.delete(doc.ref);
  }
  batch.delete(db.collection(EQUIPMENT_PRODUCTS_COLLECTION).doc(productId));
  await batch.commit();
  try {
    await deleteProductImages(productId);
  } catch (error) {
    console.error("[equipment] delete product images", error);
  }
}
