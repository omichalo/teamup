import type { EquipmentSupplierLine } from "./types";

export type EquipmentSupplierReceivedLine = {
  productId: string;
  variantId: string;
  receivedQty: number;
};

export function supplierLineKey(line: {
  productId: string;
  variantId: string;
}): string {
  return `${line.productId}__${line.variantId}`;
}

export function todayIsoDate(now = new Date()): string {
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function formatSupplierMailDate(isoDate: string): string {
  const date = new Date(`${isoDate}T12:00:00`);
  if (Number.isNaN(date.getTime())) return isoDate;
  return date.toLocaleDateString("fr-FR", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

export function withSupplierLineDefaults(
  line: Omit<EquipmentSupplierLine, "receivedQty"> & {
    receivedQty?: number | null;
  }
): EquipmentSupplierLine {
  return {
    ...line,
    receivedQty: line.receivedQty ?? null,
  };
}

export function buildSupplierOrderMail(params: {
  partnerName: string;
  partnerOrderNumber: string | null;
  orderedAt: string | null;
  lines: EquipmentSupplierLine[];
}): string {
  const header = params.partnerOrderNumber
    ? `Voici la commande ${params.partnerOrderNumber}`
    : params.orderedAt
      ? `Voici la commande du ${formatSupplierMailDate(params.orderedAt)}`
      : "Voici la commande SQY Ping";
  const lines = params.lines.map((line) => {
    const ref = line.partnerSku ? ` · Réf. ${line.partnerSku}` : "";
    return `- ${line.quantity} × ${line.name} · ${line.variantLabel}${ref}`;
  });
  return [
    "Bonjour,",
    "",
    `${header} pour ${params.partnerName}.`,
    "",
    ...lines,
    "",
    "Merci.",
  ].join("\n");
}

export function applyReceivedQuantities(
  lines: EquipmentSupplierLine[],
  received: EquipmentSupplierReceivedLine[] | undefined
): EquipmentSupplierLine[] {
  if (!received) {
    return lines.map((line) => ({ ...line, receivedQty: line.quantity }));
  }
  const byKey = new Map(
    received.map((item) => [supplierLineKey(item), item.receivedQty])
  );
  return lines.map((line) => {
    const receivedQty = byKey.get(supplierLineKey(line));
    if (receivedQty == null) {
      throw new Error("Indique la quantité reçue pour chaque article.");
    }
    if (receivedQty < 0 || receivedQty > line.quantity) {
      throw new Error("Quantité reçue invalide.");
    }
    return { ...line, receivedQty };
  });
}

export function receivedLinesForStock(
  lines: EquipmentSupplierLine[]
): Array<{ productId: string; variantId: string; quantity: number }> {
  return lines
    .filter((line) => (line.receivedQty ?? 0) > 0)
    .map((line) => ({
      productId: line.productId,
      variantId: line.variantId,
      quantity: line.receivedQty ?? 0,
    }));
}
