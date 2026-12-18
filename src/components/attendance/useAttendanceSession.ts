"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { readJsonResponse } from "@/lib/http/read-json-response";
import type { AttendanceMarkKind } from "@/lib/attendance/constants";
import { patchSessionPresence } from "@/lib/attendance/patch-session-presence";
import type { AttendanceSessionPayload } from "@/lib/attendance/types";

async function readError(res: Response, fallback: string): Promise<string> {
  const json = await readJsonResponse<{ error?: string }>(res);
  return json.error ?? fallback;
}

export function useAttendanceSession(date: string, slotId: string | null) {
  const [session, setSession] = useState<AttendanceSessionPayload | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busyKeys, setBusyKeys] = useState<ReadonlySet<string>>(() => new Set());
  const busyKeysRef = useRef(new Set<string>());

  const markBusy = useCallback((personKey: string): boolean => {
    if (busyKeysRef.current.has(personKey)) {
      return false;
    }
    busyKeysRef.current.add(personKey);
    setBusyKeys(new Set(busyKeysRef.current));
    return true;
  }, []);

  const clearBusy = useCallback((personKey: string) => {
    if (!busyKeysRef.current.has(personKey)) {
      return;
    }
    busyKeysRef.current.delete(personKey);
    setBusyKeys(new Set(busyKeysRef.current));
  }, []);

  const load = useCallback(async () => {
    if (!slotId) {
      setSession(null);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({ date, slotId });
      const res = await fetch(`/api/club/attendance/sessions?${params.toString()}`);
      const json = await readJsonResponse<{
        session?: AttendanceSessionPayload;
        error?: string;
      }>(res);
      if (!res.ok || !json.session) {
        throw new Error(json.error ?? "Impossible de charger la séance");
      }
      setSession(json.session);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erreur");
      setSession(null);
    } finally {
      setLoading(false);
    }
  }, [date, slotId]);

  useEffect(() => {
    void load();
  }, [load]);

  const togglePresent = useCallback(
    async (params: {
      personKey: string;
      kind: AttendanceMarkKind;
      registrationId?: string;
      leadId?: string;
      present: boolean;
    }) => {
      if (!slotId) return;
      if (!markBusy(params.personKey)) return;

      const nextPresent = !params.present;
      setError(null);
      let previousSession: AttendanceSessionPayload | null = null;
      setSession((prev) => {
        previousSession = prev;
        return prev ? patchSessionPresence(prev, params.personKey, nextPresent) : prev;
      });

      try {
        if (params.present) {
          const query = new URLSearchParams({
            date,
            slotId,
            kind: params.kind,
          });
          if (params.registrationId) query.set("registrationId", params.registrationId);
          if (params.leadId) query.set("leadId", params.leadId);
          const res = await fetch(`/api/club/attendance/marks?${query.toString()}`, {
            method: "DELETE",
          });
          if (!res.ok) throw new Error(await readError(res, "Impossible de dépointer"));
        } else {
          const res = await fetch("/api/club/attendance/marks", {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              date,
              slotId,
              kind: params.kind,
              registrationId: params.registrationId,
              leadId: params.leadId,
            }),
          });
          if (!res.ok) throw new Error(await readError(res, "Impossible de pointer"));
        }
      } catch (err) {
        if (previousSession) {
          setSession(previousSession);
        }
        setError(err instanceof Error ? err.message : "Erreur");
      } finally {
        clearBusy(params.personKey);
      }
    },
    [date, slotId, markBusy, clearBusy]
  );

  return { session, loading, error, setError, busyKeys, reload: load, togglePresent };
}
