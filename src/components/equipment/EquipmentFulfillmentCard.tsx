"use client";

import { useState } from "react";
import {
  Button,
  Chip,
  DialogActions,
  DialogContent,
  DialogTitle,
  MenuItem,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import { ResponsiveDialog, SectionCard } from "@/components/ui";
import { formatCentsAsEuros } from "@/lib/pricing/format";
import {
  isEquipmentOrderComplete,
  isEquipmentOrderPrepared,
  remainingReservedFromStock,
} from "@/lib/equipment/order-complete";
import { equipmentOrderSummary } from "@/lib/equipment/order-display";
import type {
  EquipmentOrder,
  EquipmentOrderStatus,
  EquipmentPickupSite,
} from "@/lib/equipment/types";
import { EquipmentFulfillmentActions } from "./EquipmentFulfillmentActions";
import { EquipmentOrderStatusChip } from "./EquipmentOrderStatusChip";

export function EquipmentFulfillmentCard({
  order,
  sites,
  canPay,
  allowDeliver = true,
  sellableBySku,
  onPatch,
  onIssueInvoice,
}: {
  order: EquipmentOrder;
  sites: EquipmentPickupSite[];
  canPay: boolean;
  allowDeliver?: boolean;
  sellableBySku: Record<string, number>;
  onPatch: (patch: {
    status?: EquipmentOrderStatus;
    pickupSiteId?: string;
    takeFromStock?: boolean;
    fulfillWaiting?: boolean;
  }) => Promise<void>;
  onIssueInvoice: () => Promise<void>;
}) {
  const [cancelOpen, setCancelOpen] = useState(false);
  const complete = isEquipmentOrderComplete(order.lines);
  const prepared = isEquipmentOrderPrepared(order.lines);
  const pickedBack = order.lines.some((line) => line.fulfilledFromStockQty > 0);
  const waitingSupply = order.lines.some((line) => line.toOrderQty > 0);
  const unpicked = complete && !prepared;

  return (
    <SectionCard
      title={order.beneficiaryName}
      description={`${order.orderNumber} · ${equipmentOrderSummary(order)} · ${formatCentsAsEuros(order.totalCents)}`}
      padding="compact"
      sx={{
        position: "relative",
        overflow: "hidden",
        "&::before": {
          content: '""',
          position: "absolute",
          left: 0,
          top: 0,
          bottom: 0,
          width: 4,
          bgcolor:
            !complete || unpicked || !order.pickupSiteId
              ? "warning.main"
              : "primary.main",
        },
      }}
      contentSx={{ pl: { xs: 2.5, sm: 3 } }}
    >
      <Stack spacing={1.25}>
        <Stack direction="row" spacing={1} useFlexGap flexWrap="wrap">
          <EquipmentOrderStatusChip status={order.status} />
          {complete ? null : (
            <Chip size="small" color="warning" label="Pas encore complet" />
          )}
          {unpicked ? (
            <Chip size="small" color="warning" label="À sortir du stock" />
          ) : null}
          <Chip
            size="small"
            color={order.paymentStatus === "paid" ? "success" : "warning"}
            label={order.paymentStatus === "paid" ? "Payée" : "À régler"}
          />
          <Chip
            size="small"
            variant="outlined"
            label={order.pickupSiteLabel ?? "Site à préciser"}
          />
          {order.invoiceNumber ? (
            <Chip size="small" variant="outlined" label={order.invoiceNumber} />
          ) : null}
          {order.receiptNumber ? (
            <Chip size="small" variant="outlined" label={order.receiptNumber} />
          ) : null}
        </Stack>
        <Stack spacing={0.75}>
          {order.lines.map((line) => {
            const notes = [
              line.toOrderQty > 0 ? `${line.toOrderQty} à commander` : "",
              remainingReservedFromStock(line) > 0
                ? `${remainingReservedFromStock(line)} à sortir du stock`
                : "",
            ].filter(Boolean);
            return (
              <Stack key={line.id} spacing={0.15}>
                <Typography variant="body2" fontWeight={600}>
                  {line.quantity} × {line.name}
                  {line.variantLabel ? ` · ${line.variantLabel}` : ""}
                </Typography>
                {notes.length > 0 ? (
                  <Typography variant="caption" color="text.secondary">
                    {notes.join(" · ")}
                  </Typography>
                ) : null}
              </Stack>
            );
          })}
        </Stack>
        {!order.pickupSiteId ? (
          <TextField
            select
            fullWidth
            label="Site de retrait"
            value=""
            onChange={async (event) => {
              await onPatch({ pickupSiteId: event.target.value });
            }}
          >
            {sites.map((site) => (
              <MenuItem key={site.id} value={site.id}>
                {site.displayLabel}
              </MenuItem>
            ))}
          </TextField>
        ) : null}
        {waitingSupply ? (
          <Typography variant="body2" color="text.secondary">
            {order.lines.some((line) => remainingReservedFromStock(line) > 0)
              ? "Il manque encore du matériel. Confirmez d’abord la sortie du stock réservé, puis ouvrez la liste à commander."
              : "Il manque encore du matériel. Ouvrez la liste à commander pour le compléter."}
          </Typography>
        ) : null}
        {unpicked && !waitingSupply ? (
          <Typography variant="body2" color="text.secondary">
            Confirmez la sortie du matériel réservé avant de pouvoir remettre la commande.
          </Typography>
        ) : null}
        {order.status === "ready" && !order.pickupSiteId ? (
          <Typography variant="body2" color="text.secondary">
            Indiquez le site de retrait pour pouvoir remettre la commande.
          </Typography>
        ) : null}
        <EquipmentFulfillmentActions
          order={order}
          canPay={canPay}
          allowDeliver={allowDeliver}
          sellableBySku={sellableBySku}
          onPatch={onPatch}
          onIssueInvoice={onIssueInvoice}
          onCancel={() => setCancelOpen(true)}
        />
      </Stack>
      <ResponsiveDialog open={cancelOpen} onClose={() => setCancelOpen(false)}>
        <DialogTitle>Annuler cette commande ?</DialogTitle>
        <DialogContent>
          <Typography>
            La commande {order.orderNumber} de {order.beneficiaryName} sera
            annulée. Cette action est définitive.
            {pickedBack
              ? " Le matériel déjà sorti du stock y reviendra."
              : ""}
            {order.paymentStatus === "paid"
              ? " Un avoir sera émis pour le règlement déjà enregistré."
              : ""}
          </Typography>
        </DialogContent>
        <DialogActions
          sx={{
            flexDirection: { xs: "column-reverse", sm: "row" },
            alignItems: { xs: "stretch", sm: "center" },
            gap: 1,
            px: 3,
            pb: 2,
          }}
        >
          <Button onClick={() => setCancelOpen(false)} sx={{ minHeight: 44 }}>
            Garder la commande
          </Button>
          <Button
            color="warning"
            variant="contained"
            sx={{ minHeight: 44 }}
            onClick={async () => {
              await onPatch({ status: "cancelled" });
              setCancelOpen(false);
            }}
          >
            Annuler la commande
          </Button>
        </DialogActions>
      </ResponsiveDialog>
    </SectionCard>
  );
}
