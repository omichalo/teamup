"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Alert, Button, Stack } from "@mui/material";
import { equipmentGestionHref } from "@/lib/equipment/gestion-tabs";
import {
  DEFAULT_EQUIPMENT_PARTNER_ID,
  equipmentPartnerLabel,
} from "@/lib/equipment/partners";
import type {
  EquipmentSupplierLine,
  EquipmentSupplierOrder,
} from "@/lib/equipment/types";
import {
  createSupplierOrder,
  fetchEquipmentStock,
  fetchSupplierBoard,
  patchSupplierOrder,
  saveEquipmentStock,
} from "./equipment-api";
import { requestErrorMessage } from "@/lib/http/user-facing-error";
import { EquipmentSupplierPanelSkeleton } from "./EquipmentPanelSkeletons";
import { EquipmentSupplierLotCard } from "./EquipmentSupplierLotCard";
import {
  EquipmentSupplierOtherToOrder,
  EquipmentSupplierToOrder,
} from "./EquipmentSupplierToOrder";

export function EquipmentSupplierPanel({
  onQueueChanged,
}: {
  onQueueChanged?: () => Promise<void>;
}) {
  const [toOrder, setToOrder] = useState<EquipmentSupplierLine[]>([]);
  const [otherToOrder, setOtherToOrder] = useState<EquipmentSupplierLine[]>([]);
  const [orders, setOrders] = useState<EquipmentSupplierOrder[]>([]);
  const [stockBySku, setStockBySku] = useState<Record<string, number>>({});
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  async function reload() {
    const [data, stock] = await Promise.all([
      fetchSupplierBoard(),
      fetchEquipmentStock(),
    ]);
    setToOrder(data.toOrder);
    setOtherToOrder(data.otherToOrder ?? []);
    setOrders(data.supplierOrders);
    const nextStock: Record<string, number> = {};
    for (const row of stock) {
      nextStock[row.sku] = Math.max(0, row.available - row.reserved);
      nextStock[`${row.productId}__${row.variantId}`] = Math.max(
        0,
        row.available - row.reserved
      );
    }
    setStockBySku(nextStock);
    await onQueueChanged?.();
  }

  useEffect(() => {
    let cancelled = false;
    reload()
      .catch((err: unknown) => {
        if (!cancelled) {
          setError(
            requestErrorMessage(err, "Lots fournisseur indisponibles") ??
              "Lots fournisseur indisponibles"
          );
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
    // Initial load only; later reloads go through run().
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function run(action: () => Promise<void>) {
    setBusy(true);
    setError(null);
    try {
      await action();
      await reload();
    } catch (err) {
      setError(
        requestErrorMessage(err, "Action impossible") ?? "Action impossible"
      );
    } finally {
      setBusy(false);
    }
  }

  if (loading) {
    return <EquipmentSupplierPanelSkeleton />;
  }

  const partnerName =
    equipmentPartnerLabel(DEFAULT_EQUIPMENT_PARTNER_ID) ?? "RG Sport";
  const openLots = orders.filter(
    (order) => order.status === "draft" || order.status === "ordered"
  );
  const closedLots = orders.filter(
    (order) => order.status === "received" || order.status === "cancelled"
  );

  return (
    <Stack spacing={2}>
      {error ? <Alert severity="error">{error}</Alert> : null}
      <Button
        component={Link}
        href={equipmentGestionHref("preparation")}
        variant="outlined"
        sx={{ minHeight: 44, alignSelf: { xs: "stretch", sm: "flex-start" } }}
      >
        Voir les commandes à préparer
      </Button>
      <EquipmentSupplierToOrder
        partnerName={partnerName}
        lines={toOrder}
        busy={busy}
        onCreate={(lines) =>
          run(async () => {
            await createSupplierOrder({
              lines,
              notes: "",
              partnerId: DEFAULT_EQUIPMENT_PARTNER_ID,
            });
          })
        }
      />
      <EquipmentSupplierOtherToOrder
        lines={otherToOrder}
        stockBySku={stockBySku}
        busy={busy}
        onReceive={(line, quantity) =>
          run(async () => {
            await saveEquipmentStock({
              mode: "inbound",
              productId: line.productId,
              variantId: line.variantId,
              quantity,
              reason: "Réception hors RG Sport",
            });
          })
        }
      />
      {openLots.map((order) => (
        <EquipmentSupplierLotCard
          key={order.id}
          order={order}
          fallbackPartnerName={partnerName}
          busy={busy}
          onMarkOrdered={(input) =>
            run(async () => {
              await patchSupplierOrder(order.id, {
                status: "ordered",
                orderedAt: input.orderedAt,
                partnerOrderNumber: input.partnerOrderNumber,
              });
            })
          }
          onReceive={(receivedLines) =>
            run(async () => {
              await patchSupplierOrder(order.id, {
                status: "received",
                receivedLines,
              });
            })
          }
        />
      ))}
      {closedLots.length > 0 ? (
        <EquipmentSupplierClosedLots
          lots={closedLots}
          fallbackPartnerName={partnerName}
        />
      ) : null}
    </Stack>
  );
}

function EquipmentSupplierClosedLots({
  lots,
  fallbackPartnerName,
}: {
  lots: EquipmentSupplierOrder[];
  fallbackPartnerName: string;
}) {
  const [open, setOpen] = useState(false);
  const label = useMemo(
    () =>
      open
        ? "Masquer les lots déjà reçus"
        : `Lots déjà reçus (${lots.length})`,
    [lots.length, open]
  );
  return (
    <Stack spacing={1.5}>
      <Button
        variant="outlined"
        onClick={() => setOpen((current) => !current)}
        sx={{ minHeight: 44, alignSelf: { xs: "stretch", sm: "flex-start" } }}
      >
        {label}
      </Button>
      {open
        ? lots.map((order) => (
            <EquipmentSupplierLotCard
              key={order.id}
              order={order}
              fallbackPartnerName={fallbackPartnerName}
              busy={false}
              onMarkOrdered={async () => undefined}
              onReceive={async () => undefined}
            />
          ))
        : null}
    </Stack>
  );
}
