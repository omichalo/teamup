"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Alert, Box, Button, Divider, Stack, Typography } from "@mui/material";
import ShoppingBagOutlined from "@mui/icons-material/ShoppingBagOutlined";
import { SectionCard } from "@/components/ui";
import { requestErrorMessage } from "@/lib/http/user-facing-error";
import { useAuth } from "@/hooks/useAuth";
import { isStaffOrderForMember } from "@/lib/equipment/card-checkout";
import { EQUIPMENT_LINKED_CHOICE_COPY } from "@/lib/equipment/linked-acting";
import {
  EQUIPMENT_CART_SELF_HELPER,
  EQUIPMENT_PAY_CARD_LABEL,
  EQUIPMENT_PAY_OTHER_LABEL,
  EQUIPMENT_SAVE_MEMBER_ORDER_LABEL,
  equipmentCartMemberHelper,
} from "@/lib/equipment/payment-copy";
import { formatCentsAsEuros } from "@/lib/pricing/format";
import type {
  EquipmentPickupSite,
  EquipmentPublicProduct,
} from "@/lib/equipment/types";
import { formatVariantLabel } from "@/lib/equipment/variants";
import {
  createEquipmentOrderRequest,
  fetchEquipmentPickupSites,
  fetchEquipmentProducts,
  startEquipmentCheckout,
} from "./equipment-api";
import { EquipmentCheckoutHandoff } from "./EquipmentCheckoutHandoff";
import {
  EquipmentCartBodySkeleton,
  EquipmentOrderDetailPageSkeleton,
} from "./EquipmentRouteSkeletons";
import { EquipmentCartLines } from "./EquipmentCartLines";
import { EquipmentPickupSiteField } from "./EquipmentPickupSiteField";
import { EquipmentShopChrome } from "./EquipmentShopChrome";
import { EquipmentShopEmpty } from "./EquipmentShopEmpty";
import { beneficiaryCartKey, useEquipmentCart } from "./use-equipment-cart";
import { useEquipmentActing } from "./use-equipment-acting";

export function EquipmentCartClient() {
  const router = useRouter();
  const { user } = useAuth();
  const { acting, linkedReady, needsLinkedChoice } = useEquipmentActing();
  const [createdOrderId, setCreatedOrderId] = useState<string | null>(null);
  const staffForMember = Boolean(
    user?.role &&
      isStaffOrderForMember({
        role: user.role,
        registrationId: acting?.registrationId ?? null,
      })
  );
  const { items, setQuantity, clear } = useEquipmentCart(beneficiaryCartKey(acting));
  const [products, setProducts] = useState<EquipmentPublicProduct[]>([]);
  const [sites, setSites] = useState<EquipmentPickupSite[]>([]);
  const [pickupSiteId, setPickupSiteId] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [handoff, setHandoff] = useState<"card" | "order" | null>(null);

  useEffect(() => {
    fetchEquipmentProducts()
      .then(setProducts)
      .catch(() => setProducts([]))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (!linkedReady) return;
    fetchEquipmentPickupSites(acting?.registrationId)
      .then((data) => {
        setSites(data.sites);
        setPickupSiteId(data.suggestedSiteId || "");
      })
      .catch(() => setSites([]));
  }, [acting?.registrationId, linkedReady]);

  const lines = useMemo(
    () =>
      items.map((item) => {
        const product = products.find((entry) => entry.id === item.productId);
        const variant = product?.variants.find((entry) => entry.id === item.variantId);
        return {
          ...item,
          product,
          name: product?.name ?? "Article",
          variantLabel: variant ? formatVariantLabel(variant) : item.variantId,
          unitPriceCents: product?.priceCents ?? 0,
        };
      }),
    [items, products]
  );
  const total = lines.reduce(
    (sum, line) => sum + line.unitPriceCents * line.quantity,
    0
  );

  async function submit(payNow: boolean) {
    if (!linkedReady || needsLinkedChoice) {
      setError(EQUIPMENT_LINKED_CHOICE_COPY);
      return;
    }
    if (!pickupSiteId) {
      setError("Choisissez le site de retrait.");
      return;
    }
    const cardCheckout = payNow && !staffForMember;
    setBusy(true);
    setHandoff(cardCheckout ? "card" : "order");
    setError(null);
    let createdId: string | null = null;
    try {
      const order = await createEquipmentOrderRequest({
        items,
        paymentMode: cardCheckout ? "pay_now" : "pay_later",
        registrationId: acting?.registrationId ?? null,
        pickupSiteId,
      });
      createdId = order.id;
      setCreatedOrderId(order.id);
      clear();
      if (cardCheckout) {
        const url = await startEquipmentCheckout(order.id);
        if (url) {
          window.location.href = url;
          return;
        }
      }
      router.replace(`/club/materiel/commandes/${order.id}`);
    } catch (err) {
      setHandoff(null);
      if (createdId) {
        router.replace(`/club/materiel/commandes/${createdId}`);
        return;
      }
      setError(
        requestErrorMessage(err, "Commande impossible") ?? "Commande impossible"
      );
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    const onPageShow = (event: PageTransitionEvent) => {
      if (event.persisted && createdOrderId) {
        router.replace(`/club/materiel/commandes/${createdOrderId}`);
      }
    };
    window.addEventListener("pageshow", onPageShow);
    return () => window.removeEventListener("pageshow", onPageShow);
  }, [createdOrderId, router]);

  if (handoff === "card") {
    return <EquipmentCheckoutHandoff />;
  }
  if (handoff === "order") {
    return <EquipmentOrderDetailPageSkeleton />;
  }

  return (
    <EquipmentShopChrome
      title="Panier"
      subtitle="Vérifiez vos articles, choisissez le gymnase, puis validez."
      backHref="/club/materiel"
      backLabel="Boutique"
    >
      {error ? (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      ) : null}
      {loading ? <EquipmentCartBodySkeleton /> : null}
      {createdOrderId ? (
        <Alert severity="success">
          Commande enregistrée. Ouverture du suivi…
        </Alert>
      ) : null}
      {!loading && !createdOrderId && lines.length === 0 ? (
        <EquipmentShopEmpty
          icon={<ShoppingBagOutlined />}
          title="Votre panier est vide"
          detail="Parcourez la boutique pour ajouter du matériel au tarif club."
        />
      ) : null}
      {!loading && !createdOrderId && lines.length > 0 ? (
        <Box
          sx={{
            display: "grid",
            gap: 2,
            gridTemplateColumns: { xs: "1fr", md: "minmax(0, 1.4fr) minmax(280px, 0.8fr)" },
            alignItems: "start",
          }}
        >
          <EquipmentCartLines lines={lines} onQuantity={setQuantity} />
          <Box sx={{ position: { md: "sticky" }, top: { md: 16 } }}>
            <SectionCard padding="compact" title="Votre commande">
              <Stack spacing={1.5}>
                <Stack direction="row" justifyContent="space-between">
                  <Typography color="text.secondary">
                    {lines.length} article{lines.length > 1 ? "s" : ""}
                  </Typography>
                  <Typography fontWeight={700}>{formatCentsAsEuros(total)}</Typography>
                </Stack>
                <Divider />
                <Stack
                  direction="row"
                  justifyContent="space-between"
                  alignItems="baseline"
                >
                  <Typography fontWeight={700}>Total</Typography>
                  <Typography variant="h6" fontWeight={800} color="primary">
                    {formatCentsAsEuros(total)}
                  </Typography>
                </Stack>
                <EquipmentPickupSiteField
                  sites={sites}
                  value={pickupSiteId}
                  onChange={setPickupSiteId}
                  disabled={busy}
                />
                <Typography color="text.secondary">
                  {staffForMember && acting?.name
                    ? equipmentCartMemberHelper(acting.name)
                    : EQUIPMENT_CART_SELF_HELPER}
                </Typography>
                {needsLinkedChoice ? (
                  <Alert severity="info">{EQUIPMENT_LINKED_CHOICE_COPY}</Alert>
                ) : null}
                {!pickupSiteId ? (
                  <Alert severity="info">
                    Choisissez le gymnase de retrait pour valider la commande.
                  </Alert>
                ) : null}
                <Box
                  sx={{
                    position: { xs: "sticky", md: "static" },
                    bottom: 0,
                  }}
                >
                  <Stack direction={{ xs: "column-reverse", sm: "row", md: "column-reverse" }} spacing={1}>
                    {staffForMember ? (
                      <Button
                        variant="contained"
                        disabled={
                          busy ||
                          !pickupSiteId ||
                          !linkedReady ||
                          needsLinkedChoice
                        }
                        onClick={() => submit(false)}
                        sx={{ minHeight: 48, width: "100%" }}
                      >
                        {EQUIPMENT_SAVE_MEMBER_ORDER_LABEL}
                      </Button>
                    ) : (
                      <>
                        <Button
                          variant="outlined"
                          disabled={
                          busy ||
                          !pickupSiteId ||
                          !linkedReady ||
                          needsLinkedChoice
                        }
                          onClick={() => submit(false)}
                          sx={{ minHeight: 48, width: "100%" }}
                        >
                          {EQUIPMENT_PAY_OTHER_LABEL}
                        </Button>
                        <Button
                          variant="contained"
                          disabled={
                          busy ||
                          !pickupSiteId ||
                          !linkedReady ||
                          needsLinkedChoice
                        }
                          onClick={() => submit(true)}
                          sx={{ minHeight: 48, width: "100%" }}
                        >
                          {EQUIPMENT_PAY_CARD_LABEL}
                        </Button>
                      </>
                    )}
                  </Stack>
                </Box>
              </Stack>
            </SectionCard>
          </Box>
        </Box>
      ) : null}
    </EquipmentShopChrome>
  );
}
