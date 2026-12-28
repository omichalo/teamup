"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import {
  Alert,
  Badge,
  Box,
  Button,
  Container,
  IconButton,
  Skeleton,
  Stack,
  useMediaQuery,
  useTheme,
} from "@mui/material";
import ArrowBack from "@mui/icons-material/ArrowBack";
import ListAltOutlined from "@mui/icons-material/ListAltOutlined";
import ShoppingCartOutlined from "@mui/icons-material/ShoppingCartOutlined";
import Inventory2Outlined from "@mui/icons-material/Inventory2Outlined";
import { FilterCard, PageHeader } from "@/components/ui";
import { useAuth } from "@/hooks/useAuth";
import { canAccessEquipmentBackoffice } from "@/lib/equipment/access";
import { EquipmentCartDrawer } from "./EquipmentCartDrawer";
import { EquipmentLinkedPicker } from "./EquipmentLinkedPicker";
import { EquipmentMemberPicker } from "./EquipmentMemberPicker";
import { useEquipmentReleaseMode } from "./EquipmentReleaseModeProvider";
import { useEquipmentCart } from "./use-equipment-cart";
import { useEquipmentActing } from "./use-equipment-acting";

const HEADER_BTN_SX = { minHeight: 44, px: 1.5 };

function ShopHeaderActions({
  labeledCart,
  onOpenCart,
  authLoading,
  roleReady,
  showMemberOrders,
  backoffice,
  salesOpen,
}: {
  labeledCart: boolean;
  onOpenCart: () => void;
  authLoading: boolean;
  roleReady: boolean;
  showMemberOrders: boolean;
  backoffice: boolean;
  salesOpen: boolean;
}) {
  const { count, ready } = useEquipmentCart();
  const reduceMotion = useMediaQuery("(prefers-reduced-motion: reduce)");
  const previousCount = useRef<number | null>(null);
  const [pulse, setPulse] = useState(false);
  const cartLabel =
    count > 0 ? `Panier, ${count} article${count > 1 ? "s" : ""}` : "Panier";
  const cartBadge = (
    <Badge
      badgeContent={count}
      color="secondary"
      sx={
        pulse
          ? {
              "@keyframes shopCartPulse": {
                "0%": { transform: "scale(1)" },
                "40%": { transform: "scale(1.18)" },
                "100%": { transform: "scale(1)" },
              },
              "& .MuiBadge-badge": {
                animation: "shopCartPulse 420ms ease",
              },
            }
          : {}
      }
    >
      <ShoppingCartOutlined />
    </Badge>
  );

  useEffect(() => {
    if (!ready) return;
    if (previousCount.current == null) {
      previousCount.current = count;
      return;
    }
    if (count > previousCount.current && !reduceMotion) {
      setPulse(true);
      previousCount.current = count;
      const timer = window.setTimeout(() => setPulse(false), 420);
      return () => window.clearTimeout(timer);
    }
    previousCount.current = count;
    return undefined;
  }, [count, ready, reduceMotion]);

  return (
    <Stack
      direction="row"
      spacing={1}
      alignItems="center"
      justifyContent={{ xs: "flex-start", sm: "flex-end" }}
      useFlexGap
      flexWrap="wrap"
    >
      {showMemberOrders ? (
        <Button
          component={Link}
          href="/club/materiel/commandes"
          variant="outlined"
          startIcon={<ListAltOutlined />}
          sx={HEADER_BTN_SX}
        >
          Mes commandes
        </Button>
      ) : null}
      {authLoading || (showMemberOrders && !roleReady) ? (
        <Skeleton variant="rounded" width={108} height={44} />
      ) : backoffice ? (
        <Button
          component={Link}
          href="/club/materiel/gestion"
          variant="outlined"
          startIcon={<Inventory2Outlined />}
          sx={HEADER_BTN_SX}
        >
          Gestion
        </Button>
      ) : null}
      {salesOpen && (labeledCart ? (
        <Button
          aria-label={cartLabel}
          color="primary"
          variant="contained"
          startIcon={cartBadge}
          onClick={onOpenCart}
          sx={HEADER_BTN_SX}
        >
          Panier
        </Button>
      ) : (
        <IconButton
          component={Link}
          href="/club/materiel/panier"
          aria-label={cartLabel}
          color="primary"
          sx={{
            width: 44,
            height: 44,
            border: 1,
            borderColor: "primary.main",
          }}
        >
          {cartBadge}
        </IconButton>
      ))}
    </Stack>
  );
}

export function EquipmentShopChrome({
  title,
  subtitle,
  backHref,
  backLabel = "Retour",
  showBeneficiaryPicker = false,
  storefront = false,
  children,
}: {
  title: string;
  subtitle?: string;
  backHref?: string;
  backLabel?: string;
  showBeneficiaryPicker?: boolean;
  storefront?: boolean;
  children: ReactNode;
}) {
  const salesOpen = useEquipmentReleaseMode() === "open";
  const theme = useTheme();
  const labeledCart = useMediaQuery(theme.breakpoints.up("sm"));
  const compactHeader = useMediaQuery(theme.breakpoints.down("sm"));
  const { user, loading: authLoading } = useAuth();
  const backoffice = user?.role
    ? canAccessEquipmentBackoffice(user.role)
    : false;
  const {
    acting,
    linked,
    staff,
    roleReady,
    linkedReady,
    showLinkedPicker,
    selfEligible,
    applyActing,
  } = useEquipmentActing(salesOpen);
  const headerActions = (
    <ShopHeaderActions
      labeledCart={labeledCart}
      onOpenCart={() => setCartOpen(true)}
      authLoading={authLoading}
      roleReady={roleReady}
      showMemberOrders={salesOpen && Boolean(user)}
      salesOpen={salesOpen}
      backoffice={backoffice}
    />
  );
  const [cartOpen, setCartOpen] = useState(false);

  return (
    <Container maxWidth="lg" sx={{ py: { xs: 1.5, md: 3 } }}>
      {backHref ? (
        <Button
          component={Link}
          href={backHref}
          startIcon={<ArrowBack />}
          sx={{ mb: 1, minHeight: 44, px: 1 }}
        >
          {backLabel}
        </Button>
      ) : null}
      {storefront ? (
        <Box sx={{ mb: 1.5, display: "flex", justifyContent: "flex-end" }}>
          {headerActions}
        </Box>
      ) : (
        <PageHeader
          eyebrow="Boutique SQY Ping"
          title={title}
          subtitle={compactHeader ? undefined : subtitle}
          marginBottom={compactHeader ? 1.5 : 2}
          actions={headerActions}
        />
      )}
      {showBeneficiaryPicker && user && !linkedReady ? (
        <Box sx={{ mb: 2 }}>
          <Skeleton variant="rounded" height={88} />
        </Box>
      ) : showBeneficiaryPicker && linkedReady && staff ? (
        <Box sx={{ mb: 2 }}>
          <FilterCard marginBottom={0} cardContentSx={{ py: 1.75 }}>
            <EquipmentMemberPicker
              acting={acting}
              onChange={applyActing}
              allowSelf={selfEligible}
            />
          </FilterCard>
        </Box>
      ) : showBeneficiaryPicker && showLinkedPicker ? (
        <Box sx={{ mb: 2 }}>
          <FilterCard marginBottom={0} cardContentSx={{ py: 1.75 }}>
            <EquipmentLinkedPicker
              beneficiaries={linked}
              acting={acting}
              onChange={applyActing}
            />
          </FilterCard>
        </Box>
      ) : null}
      {!salesOpen ? <Alert severity="info" sx={{ mb: 2 }}>Aperçu de la boutique — commandes et paiements désactivés.</Alert> : null}
      {children}
      {salesOpen ? <EquipmentCartDrawer
        open={cartOpen}
        onClose={() => setCartOpen(false)}
      /> : null}
    </Container>
  );
}
