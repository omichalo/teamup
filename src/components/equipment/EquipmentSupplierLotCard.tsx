"use client";

import { useMemo, useState } from "react";
import {
  Button,
  Checkbox,
  Chip,
  FormControlLabel,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import { SectionCard } from "@/components/ui";
import { equipmentPartnerLabel } from "@/lib/equipment/partners";
import {
  buildSupplierOrderMail,
  formatSupplierMailDate,
  supplierLineKey,
  todayIsoDate,
} from "@/lib/equipment/supplier-lot";
import type { EquipmentSupplierOrder } from "@/lib/equipment/types";
import { EquipmentDispatchSites } from "./EquipmentDispatchSites";
import { EquipmentQtyStepper } from "./EquipmentQtyStepper";
import { EquipmentSupplierLines } from "./EquipmentSupplierLines";

const LOT_LABEL: Record<EquipmentSupplierOrder["status"], string> = {
  draft: "Lot brouillon",
  ordered: "Lot commandé",
  received: "Lot reçu",
  cancelled: "Lot annulé",
};

export function EquipmentSupplierLotCard({
  order,
  fallbackPartnerName,
  busy,
  onMarkOrdered,
  onReceive,
}: {
  order: EquipmentSupplierOrder;
  fallbackPartnerName: string;
  busy: boolean;
  onMarkOrdered: (input: {
    orderedAt: string;
    partnerOrderNumber: string;
  }) => Promise<void>;
  onReceive: (
    receivedLines: Array<{
      productId: string;
      variantId: string;
      receivedQty: number;
    }>
  ) => Promise<void>;
}) {
  const partnerName =
    equipmentPartnerLabel(order.partnerId) ?? fallbackPartnerName;
  const [orderedAt, setOrderedAt] = useState(order.orderedAt ?? todayIsoDate());
  const [partnerOrderNumber, setPartnerOrderNumber] = useState(
    order.partnerOrderNumber ?? ""
  );
  const [copied, setCopied] = useState(false);
  const [received, setReceived] = useState<Record<string, number>>(() => {
    const next: Record<string, number> = {};
    for (const line of order.lines) {
      next[supplierLineKey(line)] = line.quantity;
    }
    return next;
  });

  const mail = useMemo(
    () =>
      buildSupplierOrderMail({
        partnerName,
        partnerOrderNumber: partnerOrderNumber.trim() || order.partnerOrderNumber,
        orderedAt: orderedAt || order.orderedAt,
        lines: order.lines,
      }),
    [order, orderedAt, partnerName, partnerOrderNumber]
  );

  async function copyMail() {
    await navigator.clipboard.writeText(mail);
    setCopied(true);
  }

  return (
    <SectionCard
      title={`${LOT_LABEL[order.status]} · ${partnerName}`}
      padding="compact"
    >
      <Stack spacing={1.25}>
        <Stack direction="row" spacing={1} useFlexGap flexWrap="wrap">
          <Chip
            size="small"
            color={
              order.status === "received"
                ? "success"
                : order.status === "ordered"
                  ? "info"
                  : "default"
            }
            label={
              order.status === "draft"
                ? "À envoyer"
                : order.status === "ordered"
                  ? "En attente de réception"
                  : order.status === "received"
                    ? order.dispatch && order.dispatch.length > 0
                      ? "Réparti par gymnase"
                      : "Entré en stock"
                    : "Annulé"
            }
          />
          {order.partnerOrderNumber ? (
            <Chip
              size="small"
              variant="outlined"
              label={`N° ${order.partnerOrderNumber}`}
            />
          ) : null}
          {order.orderedAt ? (
            <Chip
              size="small"
              variant="outlined"
              label={formatSupplierMailDate(order.orderedAt)}
            />
          ) : null}
        </Stack>
        {order.status === "ordered" ? (
          order.lines.map((line) => {
            const key = supplierLineKey(line);
            const qty = received[key] ?? line.quantity;
            return (
              <Stack
                key={key}
                direction={{ xs: "column", sm: "row" }}
                spacing={1}
                alignItems={{ xs: "stretch", sm: "center" }}
                justifyContent="space-between"
              >
                <FormControlLabel
                  control={
                    <Checkbox
                      checked={qty > 0}
                      onChange={(event) =>
                        setReceived((prev) => ({
                          ...prev,
                          [key]: event.target.checked ? line.quantity : 0,
                        }))
                      }
                    />
                  }
                  label={`${line.quantity} × ${line.name} · ${line.variantLabel}`}
                  sx={{ mr: 0 }}
                />
                <EquipmentQtyStepper
                  value={qty}
                  min={0}
                  max={line.quantity}
                  onChange={(receivedQty) =>
                    setReceived((prev) => ({ ...prev, [key]: receivedQty }))
                  }
                />
              </Stack>
            );
          })
        ) : (
          <EquipmentSupplierLines lines={order.lines} />
        )}
        {order.status === "draft" || order.status === "ordered" ? (
          <TextField
            label="Mail à envoyer"
            value={mail}
            multiline
            minRows={6}
            InputProps={{ readOnly: true }}
            fullWidth
          />
        ) : null}
        {order.status === "draft" ? (
          <Stack spacing={1}>
            <Stack direction={{ xs: "column", sm: "row" }} spacing={1}>
              <TextField
                label="Date de commande"
                type="date"
                value={orderedAt}
                onChange={(event) => setOrderedAt(event.target.value)}
                InputLabelProps={{ shrink: true }}
                fullWidth
              />
              <TextField
                label="N° RG Sport"
                value={partnerOrderNumber}
                onChange={(event) => setPartnerOrderNumber(event.target.value)}
                fullWidth
              />
            </Stack>
            <Stack direction={{ xs: "column", sm: "row" }} spacing={1}>
              <Button
                variant="outlined"
                onClick={() => void copyMail()}
                sx={{ minHeight: 44, width: { xs: "100%", sm: "auto" } }}
              >
                {copied ? "Mail copié" : "Copier le mail"}
              </Button>
              <Button
                variant="contained"
                disabled={busy || partnerOrderNumber.trim().length === 0}
                onClick={() =>
                  void onMarkOrdered({
                    orderedAt,
                    partnerOrderNumber: partnerOrderNumber.trim(),
                  })
                }
                sx={{ minHeight: 44, width: { xs: "100%", sm: "auto" } }}
              >
                Marquer commandé
              </Button>
            </Stack>
          </Stack>
        ) : null}
        {order.status === "ordered" ? (
          <Stack direction={{ xs: "column", sm: "row" }} spacing={1}>
            <Button
              variant="outlined"
              onClick={() => void copyMail()}
              sx={{ minHeight: 44, width: { xs: "100%", sm: "auto" } }}
            >
              {copied ? "Mail copié" : "Copier le mail"}
            </Button>
            <Button
              variant="contained"
              disabled={busy}
              onClick={() =>
                void onReceive(
                  order.lines.map((line) => ({
                    productId: line.productId,
                    variantId: line.variantId,
                    receivedQty: received[supplierLineKey(line)] ?? 0,
                  }))
                )
              }
              sx={{ minHeight: 44, width: { xs: "100%", sm: "auto" } }}
            >
              Réceptionner et répartir
            </Button>
          </Stack>
        ) : null}
        {order.status === "received" && order.dispatch ? (
          <EquipmentDispatchSites sites={order.dispatch} />
        ) : null}
        {order.status === "received" &&
        order.lines.some(
          (line) => line.receivedQty != null && line.receivedQty < line.quantity
        ) ? (
          <Typography variant="caption" color="text.secondary">
            Les articles non reçus ne sont pas entrés en stock.
          </Typography>
        ) : null}
      </Stack>
    </SectionCard>
  );
}
