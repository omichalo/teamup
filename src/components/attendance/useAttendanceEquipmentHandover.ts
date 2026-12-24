"use client";

import { useCallback, useEffect, useState } from "react";
import { clientFetch } from "@/lib/http/client-fetch";
import { readJsonResponse } from "@/lib/http/read-json-response";
import { requestErrorMessage } from "@/lib/http/user-facing-error";
import type { EquipmentAttendanceHandover } from "@/lib/equipment/attendance-handover";
import { patchEquipmentOrder } from "@/components/equipment/equipment-api";

export function useAttendanceEquipmentHandover(
  siteId: string | null,
  enabled: boolean
) {
  const [orders, setOrders] = useState<EquipmentAttendanceHandover[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [busyOrderId, setBusyOrderId] = useState<string | null>(null);

  const reload = useCallback(async () => {
    if (!enabled || !siteId) {
      setOrders([]);
      setError(null);
      return;
    }
    try {
      const res = await clientFetch(
        `/api/club/equipment/attendance-handover?siteId=${encodeURIComponent(siteId)}`
      );
      const json = await readJsonResponse<{
        orders?: EquipmentAttendanceHandover[];
        error?: string;
      }>(res);
      if (!res.ok) {
        throw new Error(json.error ?? "Matériel à remettre indisponible");
      }
      setOrders(json.orders ?? []);
      setError(null);
    } catch (err) {
      setOrders([]);
      setError(
        requestErrorMessage(err, "Matériel à remettre indisponible") ??
          "Matériel à remettre indisponible"
      );
    }
  }, [enabled, siteId]);

  useEffect(() => {
    void reload();
  }, [reload]);

  const markDelivered = useCallback(
    async (orderId: string) => {
      setBusyOrderId(orderId);
      try {
        await patchEquipmentOrder(orderId, { status: "delivered" });
        await reload();
      } finally {
        setBusyOrderId(null);
      }
    },
    [reload]
  );

  return { orders, error, busyOrderId, markDelivered, reload };
}
