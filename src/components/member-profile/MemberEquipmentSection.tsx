"use client";

import { useEffect, useState } from "react";
import {
  Alert,
  Box,
  Chip,
  Stack,
  Typography,
} from "@mui/material";
import ShoppingBagOutlined from "@mui/icons-material/ShoppingBagOutlined";
import ChevronRight from "@mui/icons-material/ChevronRight";
import Link from "next/link";
import { EquipmentOrderStatusChip } from "@/components/equipment/EquipmentOrderStatusChip";
import { clientFetch } from "@/lib/http/client-fetch";
import { readJsonResponse } from "@/lib/http/read-json-response";
import { requestErrorMessage } from "@/lib/http/user-facing-error";
import type { MemberEquipmentOrderItem } from "@/lib/equipment/member-orders";
import { formatCentsAsEuros } from "@/lib/pricing/format";
import { MemberProfileSection } from "./MemberProfileSection";

type Props = {
  registrationId: string;
  isOwner: boolean;
};

function paymentChip(order: MemberEquipmentOrderItem) {
  if (order.status === "cancelled" && order.paymentStatus !== "paid") {
    return null;
  }
  const paid = order.paymentStatus === "paid";
  return (
    <Chip
      size="small"
      color={paid ? "success" : "warning"}
      label={paid ? "Payée" : "À régler"}
    />
  );
}

export function MemberEquipmentSection({ registrationId, isOwner }: Props) {
  const [orders, setOrders] = useState<MemberEquipmentOrderItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      setError(null);
      try {
        const res = await clientFetch(
          `/api/club/equipment/member-orders?registrationId=${encodeURIComponent(registrationId)}`,
          { credentials: "include" }
        );
        const json = await readJsonResponse<{
          orders?: MemberEquipmentOrderItem[];
          error?: string;
        }>(res);
        if (!res.ok) {
          throw new Error(json.error ?? "Commandes matériel indisponibles");
        }
        if (!cancelled) setOrders(json.orders ?? []);
      } catch (err) {
        if (!cancelled) {
          setOrders([]);
          setError(
            requestErrorMessage(err, "Commandes matériel indisponibles") ??
              "Commandes matériel indisponibles"
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, [registrationId]);

  const unpaidCount = orders.filter(
    (order) => order.status !== "cancelled" && order.paymentStatus !== "paid"
  ).length;

  return (
    <MemberProfileSection
      title="Matériel"
      subtitle={
        loading
          ? "Chargement…"
          : orders.length === 0
            ? "Aucune commande"
            : unpaidCount > 0
              ? `${orders.length} commande${orders.length > 1 ? "s" : ""} · ${unpaidCount} à régler`
              : `${orders.length} commande${orders.length > 1 ? "s" : ""}`
      }
      icon={ShoppingBagOutlined}
    >
      {error ? <Alert severity="error">{error}</Alert> : null}
      {!error && !loading && orders.length === 0 ? (
        <Typography variant="body2" color="text.secondary">
          {isOwner
            ? "Tes commandes matériel apparaîtront ici, avec leur suivi et leur règlement."
            : "Les commandes matériel de cet adhérent apparaîtront ici, avec leur suivi et leur règlement."}
        </Typography>
      ) : null}
      {!error && orders.length > 0 ? (
        <Stack spacing={1}>
          {orders.map((order) => {
            const body = (
              <Stack
                direction="row"
                spacing={1}
                alignItems="center"
                justifyContent="space-between"
              >
                <Stack spacing={0.75} sx={{ minWidth: 0, flex: 1 }}>
                  <Typography variant="body2" fontWeight={700}>
                    {order.summary}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    {[
                      order.dateLabel,
                      order.orderNumber,
                      formatCentsAsEuros(order.totalCents),
                      order.pickupSiteLabel,
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </Typography>
                  <Stack direction="row" spacing={0.75} flexWrap="wrap" useFlexGap>
                    <EquipmentOrderStatusChip status={order.status} />
                    {paymentChip(order)}
                  </Stack>
                </Stack>
                {order.canOpen ? <ChevronRight color="action" /> : null}
              </Stack>
            );

            const cardSx = {
              px: 1.25,
              py: 1.1,
              borderRadius: 2,
              border: "1px solid",
              borderColor: "divider",
              bgcolor: "rgba(40, 48, 109, 0.02)",
            } as const;

            if (!order.canOpen) {
              return (
                <Box key={order.orderId} sx={cardSx}>
                  {body}
                </Box>
              );
            }

            return (
              <Box
                key={order.orderId}
                component={Link}
                href={`/club/materiel/commandes/${encodeURIComponent(order.orderId)}`}
                sx={{
                  ...cardSx,
                  display: "block",
                  textDecoration: "none",
                  color: "inherit",
                  "&:hover": { borderColor: "primary.main" },
                }}
              >
                {body}
              </Box>
            );
          })}
        </Stack>
      ) : null}
    </MemberProfileSection>
  );
}
