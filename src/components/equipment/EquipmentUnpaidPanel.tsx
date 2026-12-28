"use client";

import { useEffect, useState } from "react";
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
import { formatCentsAsEuros } from "@/lib/pricing/format";
import { equipmentOrderSummary } from "@/lib/equipment/order-display";
import type { EquipmentOrder, EquipmentPaymentMethod } from "@/lib/equipment/types";
import {
  fetchEquipmentOrders,
  recordEquipmentPayment,
  remindEquipmentPayment,
} from "./equipment-api";
import { EquipmentUnpaidPanelSkeleton } from "./EquipmentPanelSkeletons";
import { EquipmentOrderStatusChip } from "./EquipmentOrderStatusChip";
import { requestErrorMessage } from "@/lib/http/user-facing-error";

type PendingPayment = {
  order: EquipmentOrder;
  method: Extract<EquipmentPaymentMethod, "cheque" | "cash">;
};

export function EquipmentUnpaidPanel({
  onQueueChanged,
}: {
  onQueueChanged?: () => Promise<void>;
}) {
  const [orders, setOrders] = useState<EquipmentOrder[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [pending, setPending] = useState<PendingPayment | null>(null);

  async function reload() {
    const all = await fetchEquipmentOrders("manage");
    setOrders(
      all.filter(
        (order) => order.paymentStatus === "unpaid" && order.status !== "cancelled"
      )
    );
    await onQueueChanged?.();
  }

  useEffect(() => {
    let cancelled = false;
    reload()
      .catch((err: unknown) => {
        if (cancelled) return;
        const message = requestErrorMessage(err, "Impayés indisponibles");
        if (message) setError(message);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function runAction(orderId: string, action: () => Promise<void>) {
    setBusyId(orderId);
    setError(null);
    setNotice(null);
    try {
      await action();
    } catch (err) {
      setError(
        requestErrorMessage(err, "Action impossible") ?? "Action impossible"
      );
    } finally {
      setBusyId(null);
    }
  }

  if (loading) return <EquipmentUnpaidPanelSkeleton />;

  const pendingCopy = pending
    ? pending.method === "cheque"
      ? `Le chèque de ${formatCentsAsEuros(pending.order.totalCents)} pour ${pending.order.beneficiaryName} sera enregistré.`
      : `Les espèces de ${formatCentsAsEuros(pending.order.totalCents)} pour ${pending.order.beneficiaryName} seront enregistrées.`
    : null;

  return (
    <Stack spacing={1.5}>
      {error ? <Alert severity="error">{error}</Alert> : null}
      {notice ? <Alert severity="success">{notice}</Alert> : null}
      {orders.length === 0 && !error ? (
        <Alert severity="info">
          Aucune commande matériel en attente de règlement.
        </Alert>
      ) : null}
      {orders.map((order) => (
        <SectionCard
          key={order.id}
          title={order.beneficiaryName}
          description={`${order.orderNumber} · ${equipmentOrderSummary(order)} · ${order.invoiceNumber ?? "Facture à émettre"} · ${formatCentsAsEuros(order.totalCents)}`}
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
              bgcolor: "warning.main",
            },
          }}
          contentSx={{ pl: { xs: 2.5, sm: 3 } }}
        >
          <Stack spacing={1}>
            <Stack direction="row" spacing={1} useFlexGap flexWrap="wrap">
              <EquipmentOrderStatusChip status={order.status} />
              <Chip size="small" color="warning" label="À régler" />
              {order.pickupSiteLabel ? (
                <Chip size="small" variant="outlined" label={order.pickupSiteLabel} />
              ) : null}
            </Stack>
            <Stack direction={{ xs: "column", sm: "row" }} spacing={1}>
              <Button
                variant="contained"
                disabled={busyId === order.id}
                sx={{ minHeight: 44, width: { xs: "100%", sm: "auto" } }}
                onClick={() =>
                  void runAction(order.id, async () => {
                    await remindEquipmentPayment(order.id);
                    setNotice(
                      order.beneficiaryEmail
                        ? `Relance envoyée à ${order.beneficiaryEmail}.`
                        : `Relance envoyée pour ${order.beneficiaryName}.`
                    );
                  })
                }
              >
                Relancer
              </Button>
              <Button
                variant="outlined"
                disabled={busyId === order.id}
                sx={{ minHeight: 44, width: { xs: "100%", sm: "auto" } }}
                onClick={() => setPending({ order, method: "cheque" })}
              >
                Chèque reçu
              </Button>
              <Button
                variant="outlined"
                disabled={busyId === order.id}
                sx={{ minHeight: 44, width: { xs: "100%", sm: "auto" } }}
                onClick={() => setPending({ order, method: "cash" })}
              >
                Espèces reçues
              </Button>
            </Stack>
          </Stack>
        </SectionCard>
      ))}
      <ResponsiveDialog open={Boolean(pending)} onClose={() => setPending(null)}>
        <DialogTitle>Enregistrer ce règlement ?</DialogTitle>
        <DialogContent>
          <Typography>
            {pendingCopy ? `${pendingCopy} Un reçu sera émis.` : null}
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
          <Button onClick={() => setPending(null)} sx={{ minHeight: 44 }}>
            Annuler
          </Button>
          <Button
            variant="contained"
            disabled={!pending || busyId === pending.order.id}
            sx={{ minHeight: 44 }}
            onClick={() => {
              if (!pending) return;
              const { order, method } = pending;
              setPending(null);
              void runAction(order.id, async () => {
                await recordEquipmentPayment(order.id, method);
                await reload();
              });
            }}
          >
            Confirmer le règlement
          </Button>
        </DialogActions>
      </ResponsiveDialog>
    </Stack>
  );
}
