"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { canOrderEquipmentForMember } from "@/lib/equipment/access";
import {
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

export function useEquipmentActing() {
  const { user } = useAuth();
  const staff = user?.role ? canOrderEquipmentForMember(user.role) : false;
  const roleReady = Boolean(user?.role);
  const [acting, setActing] = useState<EquipmentActingBeneficiary | null>(null);
  const [linked, setLinked] = useState<EquipmentBeneficiary[] | null>(null);

  useEffect(() => {
    const sync = () => setActing(readActingBeneficiary(user?.id));
    sync();
    window.addEventListener("teamup-equipment-cart", sync);
    return () => window.removeEventListener("teamup-equipment-cart", sync);
  }, [user?.id]);

  useEffect(() => {
    if (!roleReady) return;
    if (staff) {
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
  }, [roleReady, staff, user?.id]);

  useEffect(() => {
    if (!user?.id || staff || linked === null) return;
    const stored = readActingBeneficiary(user.id);
    const resolved = resolveLinkedActingBeneficiary(linked, stored);
    if (!sameActingBeneficiary(stored, resolved)) {
      writeActingBeneficiary(user.id, resolved);
    }
  }, [linked, staff, user?.id]);

  function applyActing(value: EquipmentActingBeneficiary | null) {
    writeActingBeneficiary(user?.id, value);
    setActing(value);
  }

  const linkedList = linked ?? [];
  const linkedReady = roleReady && (staff || linked !== null);

  return {
    acting,
    linked: linkedList,
    staff,
    roleReady,
    linkedReady,
    showLinkedPicker:
      linkedReady && !staff && shouldShowLinkedBeneficiaryPicker(linkedList),
    needsLinkedChoice:
      linkedReady &&
      !staff &&
      needsLinkedBeneficiaryChoice(linkedList, acting),
    applyActing,
  };
}
