"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Alert,
  Chip,
  InputAdornment,
  MenuItem,
  Stack,
  TextField,
} from "@mui/material";
import Search from "@mui/icons-material/Search";
import { FilterCard } from "@/components/ui";
import {
  isEquipmentPreparationOrder,
  matchesEquipmentOrderQuery,
  matchesEquipmentPreparationFilter,
  type EquipmentPreparationFilter,
} from "@/lib/equipment/gestion-queues";
import type { EquipmentOrder, EquipmentPickupSite } from "@/lib/equipment/types";
import {
  fetchEquipmentOrders,
  fetchEquipmentPickupSites,
  fetchEquipmentStock,
  issueEquipmentInvoice,
  patchEquipmentOrder,
} from "./equipment-api";
import { EquipmentQueuePanelSkeleton } from "./EquipmentPanelSkeletons";
import { EquipmentFulfillmentCard } from "./EquipmentFulfillmentCard";
import { requestErrorMessage } from "@/lib/http/user-facing-error";

const STATUS_FILTERS: Array<{ id: EquipmentPreparationFilter; label: string }> = [
  { id: "all", label: "Toutes" },
  { id: "submitted", label: "Commandée" },
  { id: "preparing", label: "En préparation" },
  { id: "missing-site", label: "Site à préciser" },
];

export function EquipmentFulfillmentPanel({
  canPay,
  onQueueChanged,
}: {
  canPay: boolean;
  onQueueChanged?: () => Promise<void>;
}) {
  const [orders, setOrders] = useState<EquipmentOrder[]>([]);
  const [sites, setSites] = useState<EquipmentPickupSite[]>([]);
  const [sellableBySku, setSellableBySku] = useState<Record<string, number>>(
    {}
  );
  const [siteFilter, setSiteFilter] = useState("all");
  const [statusFilter, setStatusFilter] =
    useState<EquipmentPreparationFilter>("all");
  const [query, setQuery] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  async function reload() {
    const [nextOrders, stock] = await Promise.all([
      fetchEquipmentOrders("manage"),
      fetchEquipmentStock(),
    ]);
    setOrders(nextOrders);
    const nextSellable: Record<string, number> = {};
    for (const record of stock) {
      nextSellable[record.sku] = Math.max(0, record.available - record.reserved);
    }
    setSellableBySku(nextSellable);
    await onQueueChanged?.();
  }

  useEffect(() => {
    let cancelled = false;
    Promise.all([reload(), fetchEquipmentPickupSites()])
      .then(([, pickup]) => {
        if (!cancelled) setSites(pickup.sites);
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
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const open = orders.filter(isEquipmentPreparationOrder);
  const visible = useMemo(() => {
    return open.filter((order) => {
      if (siteFilter === "missing" && order.pickupSiteId) return false;
      if (
        siteFilter !== "all" &&
        siteFilter !== "missing" &&
        order.pickupSiteId !== siteFilter
      ) {
        return false;
      }
      if (!matchesEquipmentPreparationFilter(order, statusFilter)) return false;
      return matchesEquipmentOrderQuery(order, query);
    });
  }, [open, query, siteFilter, statusFilter]);

  if (loading) {
    return <EquipmentQueuePanelSkeleton />;
  }

  if (error && orders.length === 0) {
    return <Alert severity="error">{error}</Alert>;
  }

  if (open.length === 0 && !error) {
    return (
      <Alert severity="info">
        Aucune commande matériel à préparer pour le moment.
      </Alert>
    );
  }

  return (
    <Stack spacing={1.5}>
      {error ? <Alert severity="error">{error}</Alert> : null}
      <FilterCard marginBottom={0}>
        <Stack spacing={1.5}>
          <TextField
            label="Rechercher un adhérent ou un n° de commande"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            fullWidth
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <Search />
                </InputAdornment>
              ),
            }}
          />
          <TextField
            select
            fullWidth
            label="Site de retrait"
            value={siteFilter}
            onChange={(event) => setSiteFilter(event.target.value)}
          >
            <MenuItem value="all">Tous les sites</MenuItem>
            {sites.map((site) => (
              <MenuItem key={site.id} value={site.id}>
                {site.displayLabel}
              </MenuItem>
            ))}
            <MenuItem value="missing">Site à préciser</MenuItem>
          </TextField>
          <Stack direction="row" spacing={1} useFlexGap flexWrap="wrap">
            {STATUS_FILTERS.map((item) => (
              <Chip
                key={item.id}
                label={item.label}
                color={statusFilter === item.id ? "secondary" : "default"}
                variant={statusFilter === item.id ? "filled" : "outlined"}
                onClick={() => setStatusFilter(item.id)}
                sx={{ minHeight: 40 }}
              />
            ))}
          </Stack>
        </Stack>
      </FilterCard>
      {visible.length === 0 ? (
        <Alert severity="info">Aucune commande pour ces filtres.</Alert>
      ) : null}
      {visible.map((order) => (
        <EquipmentFulfillmentCard
          key={order.id}
          order={order}
          sites={sites}
          canPay={canPay}
          allowDeliver={false}
          sellableBySku={sellableBySku}
          onPatch={async (patch) => {
            try {
              await patchEquipmentOrder(order.id, patch);
              await reload();
            } catch (err) {
              setError(
                requestErrorMessage(err, "Mise à jour impossible") ??
                  "Mise à jour impossible"
              );
            }
          }}
          onIssueInvoice={async () => {
            try {
              await issueEquipmentInvoice(order.id);
              await reload();
            } catch (err) {
              setError(
                requestErrorMessage(err, "Facture indisponible") ??
                  "Facture indisponible"
              );
            }
          }}
        />
      ))}
    </Stack>
  );
}
