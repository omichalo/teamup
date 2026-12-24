"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Alert,
  Card,
  CardActionArea,
  Chip,
  Stack,
  Typography,
} from "@mui/material";
import ChevronRight from "@mui/icons-material/ChevronRight";
import ListAltOutlined from "@mui/icons-material/ListAltOutlined";
import { formatCentsAsEuros } from "@/lib/pricing/format";
import {
  equipmentOrderSummary,
  formatEquipmentOrderDate,
} from "@/lib/equipment/order-display";
import type { EquipmentOrder } from "@/lib/equipment/types";
import { requestErrorMessage } from "@/lib/http/user-facing-error";
import { fetchEquipmentOrders } from "./equipment-api";
import { EquipmentOrdersBodySkeleton } from "./EquipmentRouteSkeletons";
import { EquipmentOrderStatusChip } from "./EquipmentOrderStatusChip";
import { EquipmentShopChrome } from "./EquipmentShopChrome";
import { EquipmentShopEmpty } from "./EquipmentShopEmpty";

export function EquipmentOrdersClient() {
  const [orders, setOrders] = useState<EquipmentOrder[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    fetchEquipmentOrders()
      .then((next) => {
        if (!cancelled) setOrders(next);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        const message = requestErrorMessage(err, "Commandes indisponibles");
        if (message) setError(message);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <EquipmentShopChrome
      title="Mes commandes"
      subtitle="Suivez la préparation, le retrait et le règlement de votre matériel."
      backHref="/club/materiel"
      backLabel="Boutique"
      showBeneficiaryPicker={false}
    >
      {error ? <Alert severity="error">{error}</Alert> : null}
      {loading ? <EquipmentOrdersBodySkeleton /> : null}
      {!loading && orders.length === 0 && !error ? (
        <EquipmentShopEmpty
          icon={<ListAltOutlined />}
          title="Pas encore de commande"
          detail="Parcourez la boutique pour commander du matériel au tarif club."
        />
      ) : null}
      {!loading && orders.length > 0 ? (
        <Stack spacing={1.5}>
          {orders.map((order) => {
            const dateLabel = formatEquipmentOrderDate(order.createdAt);
            return (
              <Card
                key={order.id}
                variant="outlined"
                sx={{
                  overflow: "hidden",
                  transition: "border-color 120ms ease, box-shadow 120ms ease",
                  "&:hover": {
                    borderColor: "primary.main",
                    boxShadow: "0 0 0 1px rgba(40,48,109,0.16)",
                  },
                }}
              >
                <CardActionArea
                  component={Link}
                  href={`/club/materiel/commandes/${order.id}`}
                  sx={{ p: 2, minHeight: 88 }}
                >
                  <Stack
                    direction="row"
                    justifyContent="space-between"
                    alignItems="center"
                    spacing={1}
                  >
                    <Stack spacing={0.75} sx={{ minWidth: 0, flex: 1 }}>
                      <Stack
                        direction={{ xs: "column", sm: "row" }}
                        spacing={{ xs: 0.25, sm: 1 }}
                        alignItems={{ sm: "baseline" }}
                      >
                        <Typography fontWeight={800} color="primary">
                          {order.orderNumber}
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
                          {[dateLabel, order.beneficiaryName]
                            .filter(Boolean)
                            .join(" · ")}
                        </Typography>
                      </Stack>
                      <Typography sx={{ wordBreak: "break-word" }}>
                        {equipmentOrderSummary(order)}
                      </Typography>
                      <Typography variant="body2" color="text.secondary">
                        {[
                          formatCentsAsEuros(order.totalCents),
                          order.pickupSiteLabel,
                        ]
                          .filter(Boolean)
                          .join(" · ")}
                      </Typography>
                      <Stack direction="row" spacing={1} useFlexGap flexWrap="wrap">
                        <EquipmentOrderStatusChip status={order.status} />
                        {order.status !== "cancelled" ? (
                          <Chip
                            size="small"
                            color={
                              order.paymentStatus === "paid" ? "success" : "warning"
                            }
                            label={
                              order.paymentStatus === "paid" ? "Payée" : "À régler"
                            }
                          />
                        ) : null}
                      </Stack>
                    </Stack>
                    <ChevronRight color="action" />
                  </Stack>
                </CardActionArea>
              </Card>
            );
          })}
        </Stack>
      ) : null}
    </EquipmentShopChrome>
  );
}
