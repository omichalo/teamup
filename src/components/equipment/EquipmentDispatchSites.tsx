"use client";

import { Stack, Typography } from "@mui/material";
import { SectionCard } from "@/components/ui";
import type { EquipmentDispatchSite } from "@/lib/equipment/types";

export function EquipmentDispatchSites({
  sites,
}: {
  sites: EquipmentDispatchSite[];
}) {
  if (sites.length === 0) {
    return (
      <Typography variant="body2" color="text.secondary">
        Aucune commande n’attendait cet arrivage. Le stock club a été mis à jour.
      </Typography>
    );
  }
  return (
    <Stack spacing={1.25}>
      {sites.map((site) => (
        <SectionCard
          key={site.siteId ?? "missing"}
          title={site.siteLabel}
          padding="compact"
        >
          <Stack spacing={1}>
            {site.orders.map((order) => (
              <Stack key={order.orderId} spacing={0.25}>
                <Typography fontWeight={700}>
                  {order.beneficiaryName} · {order.orderNumber}
                </Typography>
                {order.lines.map((line) => (
                  <Typography
                    key={`${order.orderId}-${line.name}-${line.variantLabel}`}
                    variant="body2"
                  >
                    {line.quantity} × {line.name} · {line.variantLabel}
                  </Typography>
                ))}
              </Stack>
            ))}
          </Stack>
        </SectionCard>
      ))}
    </Stack>
  );
}
