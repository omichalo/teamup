"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Alert,
  Button,
  Checkbox,
  FormControlLabel,
  Stack,
  Typography,
} from "@mui/material";
import { SectionCard } from "@/components/ui";
import { supplierLineKey } from "@/lib/equipment/supplier-lot";
import type { EquipmentSupplierLine } from "@/lib/equipment/types";
import { EquipmentQtyStepper } from "./EquipmentQtyStepper";

type DraftLine = {
  selected: boolean;
  quantity: number;
};

export function EquipmentSupplierToOrder({
  partnerName,
  lines,
  busy,
  onCreate,
}: {
  partnerName: string;
  lines: EquipmentSupplierLine[];
  busy: boolean;
  onCreate: (lines: EquipmentSupplierLine[]) => Promise<void>;
}) {
  const [draft, setDraft] = useState<Record<string, DraftLine>>({});

  useEffect(() => {
    const next: Record<string, DraftLine> = {};
    for (const line of lines) {
      next[supplierLineKey(line)] = {
        selected: true,
        quantity: line.quantity,
      };
    }
    setDraft(next);
  }, [lines]);

  const selectedLines = useMemo(
    () =>
      lines
        .map((line) => {
          const current = draft[supplierLineKey(line)];
          if (!current?.selected) return null;
          return { ...line, quantity: current.quantity };
        })
        .filter((line): line is EquipmentSupplierLine => line != null),
    [draft, lines]
  );

  return (
    <SectionCard title={`À commander chez ${partnerName}`}>
      <Stack spacing={1.25}>
        {lines.length === 0 ? (
          <Alert severity="info">Rien à commander chez {partnerName}.</Alert>
        ) : (
          lines.map((line) => {
            const key = supplierLineKey(line);
            const current = draft[key] ?? {
              selected: true,
              quantity: line.quantity,
            };
            const extra = Math.max(0, current.quantity - line.quantity);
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
                      checked={current.selected}
                      onChange={(event) =>
                        setDraft((prev) => ({
                          ...prev,
                          [key]: {
                            ...current,
                            selected: event.target.checked,
                          },
                        }))
                      }
                    />
                  }
                  label={
                    <Stack spacing={0.25}>
                      <Typography variant="body2">
                        {line.name} · {line.variantLabel}
                        {line.partnerSku ? ` · Réf. ${line.partnerSku}` : ""}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        {line.quantity} demandé{line.quantity > 1 ? "s" : ""}
                        {extra > 0
                          ? ` · ${extra} pour le stock club`
                          : ""}
                      </Typography>
                    </Stack>
                  }
                  sx={{ alignItems: "flex-start", mr: 0 }}
                />
                <EquipmentQtyStepper
                  value={current.quantity}
                  min={1}
                  max={200}
                  onChange={(quantity) =>
                    setDraft((prev) => ({
                      ...prev,
                      [key]: { ...current, quantity },
                    }))
                  }
                />
              </Stack>
            );
          })
        )}
        {lines.length > 0 ? (
          <Stack direction={{ xs: "column", sm: "row" }} spacing={1} useFlexGap>
            <Button
              variant="outlined"
              onClick={() => window.print()}
              sx={{ minHeight: 48, width: { xs: "100%", sm: "auto" } }}
            >
              Imprimer la liste d’achat
            </Button>
            <Button
              variant="contained"
              disabled={busy || selectedLines.length === 0}
              onClick={() => void onCreate(selectedLines)}
              sx={{ minHeight: 48, width: { xs: "100%", sm: "auto" } }}
            >
              Créer un lot
            </Button>
          </Stack>
        ) : null}
      </Stack>
    </SectionCard>
  );
}

export function EquipmentSupplierOtherToOrder({
  lines,
  stockBySku,
  busy,
  onReceive,
}: {
  lines: EquipmentSupplierLine[];
  stockBySku: Record<string, number>;
  busy: boolean;
  onReceive: (line: EquipmentSupplierLine, quantity: number) => Promise<void>;
}) {
  const [qty, setQty] = useState<Record<string, number>>({});

  useEffect(() => {
    const next: Record<string, number> = {};
    for (const line of lines) {
      next[supplierLineKey(line)] = line.quantity;
    }
    setQty(next);
  }, [lines]);

  if (lines.length === 0) return null;
  return (
    <SectionCard title="À commander hors RG Sport">
      <Stack spacing={1.25}>
        <Alert severity="info">
          Ces articles ne sont pas rattachés à RG Sport. Commandez-les à part,
          puis réceptionnez-les ici : le stock sert d’abord les commandes en
          attente.
        </Alert>
        {lines.map((line) => {
          const key = supplierLineKey(line);
          const currentQty = qty[key] ?? line.quantity;
          const sellable = stockBySku[`${line.productId}__${line.variantId}`] ?? 0;
          return (
            <Stack
              key={key}
              direction={{ xs: "column", sm: "row" }}
              spacing={1}
              alignItems={{ xs: "stretch", sm: "center" }}
              justifyContent="space-between"
            >
              <Stack spacing={0.25} sx={{ minWidth: 0 }}>
                <Typography variant="body2">
                  {line.quantity} × {line.name} · {line.variantLabel}
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  {sellable > 0
                    ? `${sellable} déjà disponible${sellable > 1 ? "s" : ""} en stock`
                    : "Rien en stock pour le moment"}
                </Typography>
              </Stack>
              <Stack direction={{ xs: "column", sm: "row" }} spacing={1}>
                <EquipmentQtyStepper
                  value={currentQty}
                  min={1}
                  max={200}
                  onChange={(quantity) =>
                    setQty((prev) => ({ ...prev, [key]: quantity }))
                  }
                />
                <Button
                  variant="contained"
                  disabled={busy}
                  onClick={() => void onReceive(line, currentQty)}
                  sx={{ minHeight: 48, width: { xs: "100%", sm: "auto" } }}
                >
                  Réceptionner
                </Button>
              </Stack>
            </Stack>
          );
        })}
      </Stack>
    </SectionCard>
  );
}
