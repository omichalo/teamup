"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  Alert,
  Button,
  Chip,
  DialogActions,
  DialogContent,
  DialogTitle,
  Stack,
  Typography,
} from "@mui/material";
import { ResponsiveDialog, SectionCard } from "@/components/ui";
import { useAuth } from "@/hooks/useAuth";
import { requestErrorMessage } from "@/lib/http/user-facing-error";
import { canStartEquipmentCardCheckout } from "@/lib/equipment/card-checkout";
import {
  EQUIPMENT_CHECKOUT_CANCELLED_COPY,
  EQUIPMENT_PAY_CARD_LABEL,
  equipmentUnpaidOrderCopy,
} from "@/lib/equipment/payment-copy";
import {
  equipmentOrderSummary,
  formatEquipmentOrderDate,
} from "@/lib/equipment/order-display";
import { equipmentPickupSentence } from "@/lib/equipment/pickup-copy";
import type { EquipmentOrder } from "@/lib/equipment/types";
import {
  fetchEquipmentOrder,
  patchEquipmentOrder,
  startEquipmentCheckout,
} from "./equipment-api";
import { EquipmentCheckoutHandoff } from "./EquipmentCheckoutHandoff";
import { EquipmentOrderDetailBodySkeleton } from "./EquipmentRouteSkeletons";
import { EquipmentOrderDocuments } from "./EquipmentOrderDocuments";
import { EquipmentOrderLines } from "./EquipmentOrderLines";
import { EquipmentOrderProgress } from "./EquipmentOrderProgress";
import { EquipmentOrderStatusChip } from "./EquipmentOrderStatusChip";
import { EquipmentShopChrome } from "./EquipmentShopChrome";

const PAYMENT_POLL_MS = 1500;
const PAYMENT_POLL_LIMIT = 20;

function pickupCopy(order: EquipmentOrder): string {
  if (order.status === "cancelled") {
    return "Cette commande a été annulée.";
  }
  if (order.status === "ready") {
    return equipmentPickupSentence(order, true);
  }
  if (order.status === "delivered") {
    return "Cette commande a été remise.";
  }
  if (order.paymentStatus === "paid") {
    return `Commande payée. ${equipmentPickupSentence(order, false)}`;
  }
  return equipmentPickupSentence(order, false);
}

export function EquipmentOrderDetailClient({ orderId }: { orderId: string }) {
  const { user } = useAuth();
  const searchParams = useSearchParams();
  const paymentHint = searchParams.get("payment");
  const [order, setOrder] = useState<EquipmentOrder | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [pollTimedOut, setPollTimedOut] = useState(false);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [checkoutBusy, setCheckoutBusy] = useState(false);

  useEffect(() => {
    let cancelled = false;
    fetchEquipmentOrder(orderId)
      .then((next) => {
        if (!cancelled) setOrder(next);
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setError(
            requestErrorMessage(err, "Commande introuvable") ??
              "Commande introuvable"
          );
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [orderId]);

  const unpaidAfterSuccess =
    paymentHint === "success" && order?.paymentStatus === "unpaid";

  useEffect(() => {
    if (!unpaidAfterSuccess) {
      return;
    }
    let attempts = 0;
    const timer = window.setInterval(() => {
      attempts += 1;
      void fetchEquipmentOrder(orderId)
        .then((next) => {
          setOrder(next);
          if (next.paymentStatus === "paid") {
            window.clearInterval(timer);
          }
        })
        .catch(() => undefined);
      if (attempts >= PAYMENT_POLL_LIMIT) {
        window.clearInterval(timer);
        setPollTimedOut(true);
      }
    }, PAYMENT_POLL_MS);
    return () => window.clearInterval(timer);
  }, [orderId, unpaidAfterSuccess]);

  const dateLabel = order ? formatEquipmentOrderDate(order.createdAt) : "";
  const awaitingStripeConfirm =
    paymentHint === "success" &&
    order?.paymentStatus === "unpaid" &&
    order.status !== "cancelled" &&
    !pollTimedOut;
  const canPayByCard = Boolean(
    user &&
      order &&
      canStartEquipmentCardCheckout({
        role: user.role,
        uid: user.id,
        order,
      })
  );
  const unpaidCopy =
    order && order.paymentStatus === "unpaid" && order.status !== "cancelled"
      ? equipmentUnpaidOrderCopy({ order, canPayByCard })
      : null;

  if (checkoutBusy) {
    return <EquipmentCheckoutHandoff />;
  }

  return (
    <EquipmentShopChrome
      title={order ? `Commande ${order.orderNumber}` : "Commande"}
      subtitle={
        order
          ? [dateLabel, equipmentOrderSummary(order)].filter(Boolean).join(" · ")
          : "Détail de votre commande matériel."
      }
      backHref="/club/materiel/commandes"
      backLabel="Mes commandes"
      showBeneficiaryPicker={false}
    >
      {error ? <Alert severity="error">{error}</Alert> : null}
      {paymentHint === "cancelled" ? (
        <Alert severity="warning" sx={{ mb: 2 }}>
          {EQUIPMENT_CHECKOUT_CANCELLED_COPY}
        </Alert>
      ) : null}
      {paymentHint === "success" && order?.paymentStatus === "paid" ? (
        <Alert severity="success" sx={{ mb: 2 }}>
          Paiement enregistré.
        </Alert>
      ) : null}
      {awaitingStripeConfirm ? (
        <Alert severity="info" sx={{ mb: 2 }}>
          Confirmation du paiement en cours. Cette page se met à jour toute seule.
        </Alert>
      ) : null}
      {paymentHint === "success" && pollTimedOut && order?.paymentStatus !== "paid" ? (
        <Alert severity="warning" sx={{ mb: 2 }}>
          La confirmation bancaire n’est pas encore arrivée. Recharge la page dans un
          instant.
        </Alert>
      ) : null}
      {loading ? <EquipmentOrderDetailBodySkeleton /> : null}
      {order ? (
        <Stack spacing={2}>
          <SectionCard
            padding="compact"
            title="Suivi"
            description={`Pour ${order.beneficiaryName}${
              order.pickupSiteLabel ? ` · ${order.pickupSiteLabel}` : ""
            }`}
          >
            <Stack spacing={2}>
              <Stack direction="row" spacing={1} useFlexGap flexWrap="wrap">
                {order.status === "cancelled" ? (
                  <EquipmentOrderStatusChip status={order.status} />
                ) : null}
                {order.status !== "cancelled" ? (
                  <Chip
                    color={order.paymentStatus === "paid" ? "success" : "warning"}
                    label={order.paymentStatus === "paid" ? "Payée" : "À régler"}
                  />
                ) : null}
              </Stack>
              <EquipmentOrderProgress status={order.status} />
              <Alert severity={order.status === "cancelled" ? "warning" : "info"}>
                {unpaidCopy
                  ? `${pickupCopy(order)} ${unpaidCopy}`
                  : pickupCopy(order)}
              </Alert>
            </Stack>
          </SectionCard>
          <SectionCard padding="compact" title="Articles">
            <Stack spacing={2}>
              <EquipmentOrderLines order={order} />
              <Stack spacing={1} alignItems={{ xs: "stretch", sm: "flex-start" }}>
                {order.paymentStatus === "unpaid" &&
                order.status !== "cancelled" &&
                !awaitingStripeConfirm &&
                canPayByCard ? (
                  <Button
                    variant="contained"
                    onClick={async () => {
                      setCheckoutBusy(true);
                      try {
                        const url = await startEquipmentCheckout(order.id);
                        if (url) {
                          window.location.href = url;
                          return;
                        }
                        setCheckoutBusy(false);
                      } catch (checkoutError) {
                        const next = await fetchEquipmentOrder(order.id);
                        setOrder(next);
                        setCheckoutBusy(false);
                        if (next.paymentStatus !== "paid") {
                          setError(
                            requestErrorMessage(
                              checkoutError,
                              "Paiement en ligne indisponible"
                            ) ?? "Paiement en ligne indisponible"
                          );
                        }
                      }
                    }}
                    sx={{ minHeight: 48, width: { xs: "100%", sm: "auto" } }}
                  >
                    {EQUIPMENT_PAY_CARD_LABEL}
                  </Button>
                ) : null}
                <EquipmentOrderDocuments order={order} />
                {order.status === "submitted" && order.paymentStatus === "unpaid" ? (
                  <Button
                    color="warning"
                    onClick={() => setCancelOpen(true)}
                    sx={{ minHeight: 44, width: { xs: "100%", sm: "auto" } }}
                  >
                    Annuler la commande
                  </Button>
                ) : null}
              </Stack>
            </Stack>
          </SectionCard>
        </Stack>
      ) : null}
      <ResponsiveDialog open={cancelOpen} onClose={() => setCancelOpen(false)}>
        <DialogTitle>Annuler cette commande ?</DialogTitle>
        <DialogContent>
          <Typography>
            La commande {order?.orderNumber} sera annulée. Cette action est
            définitive.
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
              if (!order) return;
              const next = await patchEquipmentOrder(order.id, {
                status: "cancelled",
              });
              setOrder(next);
              setCancelOpen(false);
            }}
          >
            Annuler la commande
          </Button>
        </DialogActions>
      </ResponsiveDialog>
    </EquipmentShopChrome>
  );
}
