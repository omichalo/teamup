import type {
  EquipmentOrder,
  EquipmentPickupSite,
  EquipmentCategoryRecord,
  EquipmentPublicProduct,
  EquipmentStockMovement,
  EquipmentStockRecord,
  EquipmentHandoffSite,
  EquipmentSupplierLine,
  EquipmentSupplierOrder,
} from "@/lib/equipment/types";
import type { EquipmentMemberHit } from "@/lib/equipment/member-catalog";
import type { EquipmentBeneficiary } from "@/lib/equipment/resolve-beneficiary";
import type { RgSportIndexEntry, RgSportProductHint } from "@/lib/equipment/rgsport-lookup";
import { clientFetch } from "@/lib/http/client-fetch";

async function parseJson<T>(response: Response): Promise<T> {
  const data = (await response.json()) as T & { error?: string };
  if (!response.ok) {
    throw new Error(data.error || "Requête impossible");
  }
  return data;
}

export async function fetchEquipmentCategories(scope?: "manage") {
  const url =
    scope === "manage"
      ? "/api/club/equipment/categories?scope=manage"
      : "/api/shop/equipment/categories";
  const data = await parseJson<{ categories: EquipmentCategoryRecord[] }>(
    await clientFetch(url)
  );
  return data.categories;
}

export async function saveEquipmentCategory(body: unknown, id?: string) {
  const url = id
    ? `/api/club/equipment/categories/${id}`
    : "/api/club/equipment/categories";
  return parseJson<{ category: EquipmentCategoryRecord }>(
    await clientFetch(url, {
      method: id ? "PATCH" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    })
  );
}

export async function fetchEquipmentProducts(scope?: "manage") {
  const url =
    scope === "manage"
      ? "/api/club/equipment/products?scope=manage"
      : "/api/shop/equipment/products";
  const data = await parseJson<{ products: EquipmentPublicProduct[] }>(
    await clientFetch(url)
  );
  return data.products;
}

export async function fetchEquipmentProduct(id: string) {
  const data = await parseJson<{ product: EquipmentPublicProduct }>(
    await clientFetch(`/api/shop/equipment/products/${id}`)
  );
  return data.product;
}

export async function createEquipmentOrderRequest(body: unknown) {
  const data = await parseJson<{ order: EquipmentOrder }>(
    await clientFetch("/api/club/equipment/orders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    })
  );
  return data.order;
}

export async function fetchEquipmentOrders(scope?: "manage") {
  const query = scope ? "?scope=manage" : "";
  const data = await parseJson<{ orders: EquipmentOrder[] }>(
    await clientFetch(`/api/club/equipment/orders${query}`)
  );
  return data.orders;
}

export async function fetchEquipmentOrder(id: string) {
  const data = await parseJson<{ order: EquipmentOrder }>(
    await clientFetch(`/api/club/equipment/orders/${id}`)
  );
  return data.order;
}

export async function patchEquipmentOrder(id: string, body: unknown) {
  const data = await parseJson<{ order: EquipmentOrder }>(
    await clientFetch(`/api/club/equipment/orders/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    })
  );
  return data.order;
}

export async function startEquipmentCheckout(id: string) {
  const data = await parseJson<{ url: string | null }>(
    await clientFetch(`/api/club/equipment/orders/${id}/checkout`, { method: "POST" })
  );
  return data.url;
}

export async function remindEquipmentPayment(id: string) {
  return parseJson<{ ok: true }>(
    await clientFetch(`/api/club/equipment/orders/${id}/remind`, { method: "POST" })
  );
}

export async function recordEquipmentPayment(id: string, method: string) {
  const data = await parseJson<{ order: EquipmentOrder }>(
    await clientFetch(`/api/club/equipment/orders/${id}/payment`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ method }),
    })
  );
  return data.order;
}

export async function issueEquipmentInvoice(id: string) {
  const data = await parseJson<{ order: EquipmentOrder }>(
    await clientFetch(`/api/club/equipment/orders/${id}/invoice`, { method: "POST" })
  );
  return data.order;
}

export async function fetchEquipmentStock() {
  const data = await parseJson<{ stock: EquipmentStockRecord[] }>(
    await clientFetch("/api/club/equipment/stock")
  );
  return data.stock;
}

export async function fetchEquipmentMovements() {
  const data = await parseJson<{ movements: EquipmentStockMovement[] }>(
    await clientFetch("/api/club/equipment/stock/movements")
  );
  return data.movements;
}

export async function saveEquipmentStock(body: unknown) {
  return parseJson(
    await clientFetch("/api/club/equipment/stock", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    })
  );
}

export async function saveEquipmentProduct(body: unknown, id?: string) {
  const url = id
    ? `/api/club/equipment/products/${id}`
    : "/api/club/equipment/products";
  return parseJson(
    await clientFetch(url, {
      method: id ? "PATCH" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    })
  );
}

export async function deleteEquipmentProductRequest(id: string) {
  return parseJson(
    await clientFetch(`/api/club/equipment/products/${id}`, { method: "DELETE" })
  );
}

export async function seedEquipmentCatalogRequest() {
  return parseJson<{ products: number; stockLines: number }>(
    await clientFetch("/api/club/equipment/seed", { method: "POST" })
  );
}

export async function importRgSportPhotos(body: {
  limit?: number;
  excludeIds?: string[];
  productIds?: string[];
}) {
  return parseJson<{
    imported: number;
    skipped: number;
    failed: number;
    processedIds: string[];
    remaining: number;
  }>(
    await clientFetch("/api/club/equipment/photos/rgsport", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    })
  );
}

export async function uploadEquipmentProductImage(id: string, file: File) {
  const form = new FormData();
  form.set("file", file);
  return parseJson(
    await clientFetch(`/api/club/equipment/products/${id}/image`, {
      method: "POST",
      body: form,
    })
  );
}

export async function fetchEquipmentMembers() {
  const data = await parseJson<{ members: EquipmentMemberHit[] }>(
    await clientFetch("/api/club/equipment/members")
  );
  return data.members;
}

export async function fetchLinkedBeneficiaries() {
  const data = await parseJson<{ beneficiaries: EquipmentBeneficiary[] }>(
    await clientFetch("/api/club/equipment/beneficiaries")
  );
  return data.beneficiaries;
}

export async function fetchEquipmentPickupSites(registrationId?: string | null) {
  const query = registrationId
    ? `?registrationId=${encodeURIComponent(registrationId)}`
    : "";
  return parseJson<{
    sites: EquipmentPickupSite[];
    suggestedSiteId: string | null;
  }>(await clientFetch(`/api/club/equipment/pickup-sites${query}`));
}

export async function fetchSupplierBoard() {
  return parseJson<{
    supplierOrders: EquipmentSupplierOrder[];
    toOrder: EquipmentSupplierLine[];
    otherToOrder: EquipmentSupplierLine[];
  }>(await clientFetch("/api/club/equipment/supplier-orders"));
}

export async function fetchEquipmentHandoff() {
  return parseJson<{ sites: EquipmentHandoffSite[] }>(
    await clientFetch("/api/club/equipment/handoff")
  );
}

export async function createSupplierOrder(body: unknown) {
  return parseJson(
    await clientFetch("/api/club/equipment/supplier-orders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    })
  );
}

export async function patchSupplierOrder(
  id: string,
  body: {
    status: string;
    orderedAt?: string;
    partnerOrderNumber?: string;
    receivedLines?: Array<{
      productId: string;
      variantId: string;
      receivedQty: number;
    }>;
  }
) {
  return parseJson(
    await clientFetch(`/api/club/equipment/supplier-orders/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    })
  );
}

export async function searchRgSport(q: string) {
  const data = await parseJson<{ results: RgSportIndexEntry[] }>(
    await clientFetch(`/api/club/equipment/rgsport?q=${encodeURIComponent(q)}`)
  );
  return data.results;
}

export async function attachEquipmentRgSportPartner(
  productId: string,
  productRef: string
) {
  const data = await parseJson<{ product: EquipmentPublicProduct }>(
    await clientFetch(`/api/club/equipment/products/${productId}/partner`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ partnerId: "rgsport", productRef }),
    })
  );
  return data.product;
}

export async function fetchRgSportHint(id: string) {
  const data = await parseJson<{ hint: RgSportProductHint }>(
    await clientFetch(`/api/club/equipment/rgsport?id=${encodeURIComponent(id)}`)
  );
  return data.hint;
}
