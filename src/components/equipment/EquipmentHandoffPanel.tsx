"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Alert,
  Button,
  Chip,
  Divider,
  MenuItem,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import { FilterCard, SectionCard } from "@/components/ui";
import { isEquipmentHandoffOrder } from "@/lib/equipment/gestion-queues";
import { equipmentGestionHref } from "@/lib/equipment/gestion-tabs";
import { EQUIPMENT_ORDER_STATUS_LABELS } from "@/lib/equipment/order-status";
import type { EquipmentHandoffSite } from "@/lib/equipment/types";
import { requestErrorMessage } from "@/lib/http/user-facing-error";
import { fetchEquipmentHandoff, patchEquipmentOrder } from "./equipment-api";
import { EquipmentHandoffPanelSkeleton } from "./EquipmentPanelSkeletons";

export function EquipmentHandoffPanel({
  canPay,
  onQueueChanged,
}: {
  canPay: boolean;
  onQueueChanged?: () => Promise<void>;
}) {
  const [sites, setSites] = useState<EquipmentHandoffSite[]>([]);
  const [siteFilter, setSiteFilter] = useState("all");
  const [scope, setScope] = useState<"ready" | "open">("ready");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);

  async function reload() {
    const data = await fetchEquipmentHandoff();
    setSites(data.sites);
    await onQueueChanged?.();
  }

  useEffect(() => {
    let cancelled = false;
    fetchEquipmentHandoff()
      .then(async (data) => {
        if (cancelled) return;
        setSites(data.sites);
        await onQueueChanged?.();
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setError(
            requestErrorMessage(err, "Feuille de remise indisponible") ??
              "Feuille de remise indisponible"
          );
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [onQueueChanged]);

  const scopedSites = useMemo(() => {
    return sites
      .map((site) => ({
        ...site,
        orders: site.orders.filter((order) =>
          scope === "ready"
            ? isEquipmentHandoffOrder({
                status: order.status,
                pickupSiteId: site.siteId,
                complete: order.complete,
              })
            : true
        ),
      }))
      .filter((site) => site.orders.length > 0);
  }, [scope, sites]);

  const visible = useMemo(() => {
    if (siteFilter === "all") return scopedSites;
    if (siteFilter === "missing") {
      return scopedSites.filter((site) => !site.siteId);
    }
    return scopedSites.filter((site) => site.siteId === siteFilter);
  }, [scopedSites, siteFilter]);

  useEffect(() => {
    if (siteFilter === "all") return;
    const stillVisible = scopedSites.some(
      (site) => (site.siteId ?? "missing") === siteFilter
    );
    if (!stillVisible) setSiteFilter("all");
  }, [scopedSites, siteFilter]);

  if (loading) {
    return <EquipmentHandoffPanelSkeleton />;
  }

  if (error && sites.length === 0) return <Alert severity="error">{error}</Alert>;

  return (
    <Stack spacing={1.5} className="equipment-handoff-print">
      {error ? <Alert severity="error">{error}</Alert> : null}
      <FilterCard marginBottom={0}>
        <Stack
          direction={{ xs: "column", sm: "row" }}
          spacing={1.5}
          useFlexGap
          alignItems={{ sm: "center" }}
        >
          <TextField
            select
            fullWidth
            label="Site de retrait"
            value={siteFilter}
            onChange={(event) => setSiteFilter(event.target.value)}
          >
            <MenuItem value="all">Tous les sites</MenuItem>
            {scopedSites.map((site) => (
              <MenuItem key={site.siteId ?? "missing"} value={site.siteId ?? "missing"}>
                {site.siteLabel}
              </MenuItem>
            ))}
          </TextField>
          <TextField
            select
            fullWidth
            label="Commandes"
            value={scope}
            onChange={(event) =>
              setScope(event.target.value === "open" ? "open" : "ready")
            }
          >
            <MenuItem value="ready">À retirer</MenuItem>
            <MenuItem value="open">Toutes les commandes ouvertes</MenuItem>
          </TextField>
          <Button
            variant="contained"
            onClick={() => window.print()}
            sx={{ minHeight: 48, width: { xs: "100%", sm: "auto" }, flexShrink: 0 }}
          >
            Imprimer la feuille
          </Button>
        </Stack>
      </FilterCard>
      {visible.length === 0 ? (
        <Alert severity="info">Aucune commande à remettre pour le moment.</Alert>
      ) : null}
      {visible.map((site) => (
        <SectionCard key={site.siteId ?? "missing"} title={site.siteLabel}>
          <Stack spacing={1.5} divider={<Divider flexItem />}>
            {site.orders.map((order) => {
              const canDeliver = isEquipmentHandoffOrder({
                status: order.status,
                pickupSiteId: site.siteId,
                complete: order.complete,
              });
              const waitingSupply = order.lines.some(
                (line) => line.missingQty > 0
              );
              return (
                <Stack key={order.orderId} spacing={0.75}>
                  <Typography fontWeight={700}>
                    {order.beneficiaryName} · {order.orderNumber}
                  </Typography>
                  <Stack direction="row" spacing={1} useFlexGap flexWrap="wrap">
                    <Chip
                      size="small"
                      color={canDeliver ? "success" : "warning"}
                      label={
                        canDeliver
                          ? "À remettre"
                          : order.complete
                            ? EQUIPMENT_ORDER_STATUS_LABELS[order.status]
                            : waitingSupply
                              ? "Pas encore complet"
                              : "À sortir du stock"
                      }
                    />
                    {!order.complete ? (
                      <Chip
                        size="small"
                        variant="outlined"
                        label={EQUIPMENT_ORDER_STATUS_LABELS[order.status]}
                      />
                    ) : null}
                    <Chip
                      size="small"
                      color={
                        order.paymentStatus === "paid" ? "success" : "warning"
                      }
                      label={
                        order.paymentStatus === "paid" ? "Payée" : "À régler"
                      }
                    />
                  </Stack>
                  {order.lines.map((line) => (
                    <Typography
                      key={`${order.orderId}-${line.name}-${line.variantLabel}`}
                      variant="body2"
                    >
                      {line.quantity} × {line.name} · {line.variantLabel}
                      {line.missingQty > 0
                        ? ` · ${line.missingQty} encore attendu${line.missingQty > 1 ? "s" : ""}`
                        : ""}
                      {line.unpickedQty > 0
                        ? ` · ${line.unpickedQty} à sortir du stock`
                        : ""}
                    </Typography>
                  ))}
                  {order.status === "ready" &&
                  order.complete &&
                  !site.siteId ? (
                    <Typography variant="body2" color="text.secondary">
                      Indiquez le site de retrait dans À préparer avant de
                      remettre la commande.
                    </Typography>
                  ) : null}
                  <Stack
                    direction={{ xs: "column", sm: "row" }}
                    spacing={1}
                    useFlexGap
                  >
                    {canDeliver ? (
                      <Button
                        variant="contained"
                        disabled={busyId === order.orderId}
                        sx={{
                          minHeight: 44,
                          width: { xs: "100%", sm: "auto" },
                          alignSelf: { sm: "flex-start" },
                        }}
                        onClick={() => {
                          setBusyId(order.orderId);
                          setError(null);
                          void patchEquipmentOrder(order.orderId, {
                            status: "delivered",
                          })
                            .then(() => reload())
                            .catch((err: unknown) =>
                              setError(
                                requestErrorMessage(err, "Remise impossible") ??
                                  "Remise impossible"
                              )
                            )
                            .finally(() => setBusyId(null));
                        }}
                      >
                        Marquer remise
                      </Button>
                    ) : null}
                    {order.status === "ready" && !site.siteId ? (
                      <Button
                        component={Link}
                        href={equipmentGestionHref("preparation")}
                        variant="outlined"
                        sx={{
                          minHeight: 44,
                          width: { xs: "100%", sm: "auto" },
                        }}
                      >
                        Préciser le site
                      </Button>
                    ) : null}
                    {canPay && order.paymentStatus !== "paid" ? (
                      <Button
                        component={Link}
                        href={equipmentGestionHref("impayes")}
                        variant="outlined"
                        sx={{
                          minHeight: 44,
                          width: { xs: "100%", sm: "auto" },
                        }}
                      >
                        Enregistrer le règlement
                      </Button>
                    ) : null}
                  </Stack>
                </Stack>
              );
            })}
          </Stack>
        </SectionCard>
      ))}
    </Stack>
  );
}
