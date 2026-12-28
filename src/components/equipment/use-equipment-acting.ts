"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { canOrderEquipmentForMember } from "@/lib/equipment/access";
import {
  linkedBeneficiariesWithRegistration,
  needsLinkedBeneficiaryChoice,
  resolveLinkedActingBeneficiary,
  sameActingBeneficiary,
  shouldShowLinkedBeneficiaryPicker,
} from "@/lib/equipment/linked-acting";
import type { EquipmentBeneficiary } from "@/lib/equipment/resolve-beneficiary";
import { fetchLinkedBeneficiaries } from "./equipment-api";
import {
  readActingBeneficiary,
  writeActingBeneficiary,
  type EquipmentActingBeneficiary,
} from "./use-equipment-cart";

export function useEquipmentActing(enabled = true) {
  const { user, loading } = useAuth();
  const staff = user?.role ? canOrderEquipmentForMember(user.role) : false;
  const roleReady = !loading && (!user || Boolean(user.role));
  const [acting, setActing] = useState<EquipmentActingBeneficiary | null>(null);
  const [linked, setLinked] = useState<EquipmentBeneficiary[] | null>(null);

  useEffect(() => {
    const sync = () => setActing(readActingBeneficiary(user?.id));
    sync();
    window.addEventListener("teamup-equipment-cart", sync);
    return () => window.removeEventListener("teamup-equipment-cart", sync);
  }, [user?.id]);

  useEffect(() => {
    if (!enabled || !roleReady) return;
    if (!user) {
      setLinked([]);
      return;
    }
    let cancelled = false;
    setLinked(null);
    fetchLinkedBeneficiaries()
      .then((items) => {
        if (!cancelled) setLinked(items);
      })
      .catch(() => {
        if (!cancelled) setLinked([]);
      });
    return () => {
      cancelled = true;
    };
  }, [enabled, roleReady, user, user?.id]);

  useEffect(() => {
    if (!enabled || !user?.id || staff || linked === null) return;
    const stored = readActingBeneficiary(user.id);
    const resolved = resolveLinkedActingBeneficiary(linked, stored);
    if (!sameActingBeneficiary(stored, resolved)) {
      writeActingBeneficiary(user.id, resolved);
    }
  }, [enabled, linked, staff, user?.id]);

  function applyActing(value: EquipmentActingBeneficiary | null) {
    writeActingBeneficiary(user?.id, value);
    setActing(value);
  }

  const linkedList = linked ?? [];
  const linkedReady = roleReady && linked !== null;
  const selfEligible =
    linkedReady && linkedBeneficiariesWithRegistration(linkedList).length > 0;

  return {
    acting,
    linked: linkedList,
    staff,
    roleReady,
    linkedReady,
    selfEligible,
    showLinkedPicker:
      linkedReady && !staff && shouldShowLinkedBeneficiaryPicker(linkedList),
    needsLinkedChoice:
      linkedReady &&
      !staff &&
      needsLinkedBeneficiaryChoice(linkedList, acting),
    applyActing,
  };
}
