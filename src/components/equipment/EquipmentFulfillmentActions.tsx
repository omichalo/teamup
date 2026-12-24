"use client";

import Link from "next/link";
import { Button, Stack, Tooltip } from "@mui/material";
import { equipmentGestionHref } from "@/lib/equipment/gestion-tabs";
import {
  canServeEquipmentWaitingFromStock,
  canTakeEquipmentOrderFromStock,
  isEquipmentOrderPrepared,
} from "@/lib/equipment/order-complete";
import type { EquipmentOrder, EquipmentOrderStatus } from "@/lib/equipment/types";

const ACTION_SX = {
  minHeight: 44,
  width: { xs: "100%", sm: "auto" },
};

export function EquipmentFulfillmentActions({
  order,
  canPay,
  allowDeliver,
  sellableBySku,
  onPatch,
  onIssueInvoice,
  onCancel,
}: {
  order: EquipmentOrder;
  canPay: boolean;
  allowDeliver: boolean;
  sellableBySku: Record<string, number>;
  onPatch: (patch: {
    status?: EquipmentOrderStatus;
    pickupSiteId?: string;
    takeFromStock?: boolean;
    fulfillWaiting?: boolean;
  }) => Promise<void>;
  onIssueInvoice: () => Promise<void>;
  onCancel: () => void;
}) {
  const canPick = canTakeEquipmentOrderFromStock(order.lines);
  const waitingSupply = order.lines.some((line) => line.toOrderQty > 0);
  const canServeWaiting = canServeEquipmentWaitingFromStock(
    order.lines,
    sellableBySku
  );
  const prepared = isEquipmentOrderPrepared(order.lines);
  const canMarkReady =
    prepared && (order.status === "submitted" || order.status === "preparing");
  const canMarkDelivered = allowDeliver && order.status === "ready" && prepared;
  const primaryPick = canPick;
  const primaryServe = !primaryPick && canServeWaiting;
  const primaryReady = !primaryPick && !primaryServe && canMarkReady;
  const primaryDeliver =
    !primaryPick && !primaryServe && !primaryReady && canMarkDelivered;

  return (
    <Stack spacing={1}>
      <Stack
        direction={{ xs: "column", sm: "row" }}
        spacing={1}
        useFlexGap
        flexWrap="wrap"
      >
        {canPick ? (
          <Tooltip
            title="À cliquer une fois le matériel réservé sorti pour cette commande. Le stock est alors décompté. Sans cette confirmation, la commande ne peut pas être remise."
            describeChild
            enterDelay={200}
            enterTouchDelay={0}
          >
            <Button
              variant={primaryPick ? "contained" : "outlined"}
              sx={ACTION_SX}
              onClick={() => onPatch({ takeFromStock: true })}
            >
              Confirmer la sortie du stock
            </Button>
          </Tooltip>
        ) : null}
        {canServeWaiting ? (
          <Tooltip
            title="À utiliser seulement si le matériel encore manquant est déjà disponible au club."
            describeChild
            enterDelay={200}
            enterTouchDelay={0}
          >
            <Button
              variant={primaryServe ? "contained" : "outlined"}
              sx={ACTION_SX}
              onClick={() => onPatch({ fulfillWaiting: true })}
            >
              Prendre le stock disponible
            </Button>
          </Tooltip>
        ) : null}
        {waitingSupply ? (
          <Tooltip
            title="Ouvre la liste des articles encore à acheter pour cette commande."
            describeChild
            enterDelay={200}
            enterTouchDelay={0}
          >
            <Button
              component={Link}
              href={equipmentGestionHref("fournisseur")}
              variant="outlined"
              sx={ACTION_SX}
            >
              Voir le matériel à commander
            </Button>
          </Tooltip>
        ) : null}
        {canMarkReady ? (
          <Tooltip
            title="La commande est complète. Elle sera prête pour le retrait."
            describeChild
            enterDelay={200}
            enterTouchDelay={0}
          >
            <Button
              variant={primaryReady ? "contained" : "outlined"}
              sx={ACTION_SX}
              onClick={() => onPatch({ status: "ready" })}
            >
              Mettre à retirer
            </Button>
          </Tooltip>
        ) : null}
        {canMarkDelivered ? (
          <Button
            variant={primaryDeliver ? "contained" : "outlined"}
            sx={ACTION_SX}
            onClick={() => onPatch({ status: "delivered" })}
          >
            Marquer remise
          </Button>
        ) : null}
        {canPay && order.paymentStatus === "unpaid" ? (
          <Button
            component={Link}
            href={equipmentGestionHref("impayes")}
            variant="outlined"
            sx={ACTION_SX}
          >
            Enregistrer le règlement
          </Button>
        ) : null}
      </Stack>
      <Stack
        direction={{ xs: "column", sm: "row" }}
        spacing={1}
        useFlexGap
        flexWrap="wrap"
        alignItems={{ sm: "center" }}
      >
        <Button
          variant="text"
          sx={ACTION_SX}
          onClick={() => onIssueInvoice()}
        >
          {order.invoiceNumber ? "Renvoyer la facture" : "Émettre la facture"}
        </Button>
        <Button color="warning" sx={ACTION_SX} onClick={onCancel}>
          Annuler la commande
        </Button>
      </Stack>
    </Stack>
  );
}
