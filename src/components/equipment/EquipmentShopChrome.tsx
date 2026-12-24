"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import {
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
import { beneficiaryCartKey, useEquipmentCart } from "./use-equipment-cart";
import { useEquipmentActing } from "./use-equipment-acting";

const HEADER_BTN_SX = { minHeight: 44, px: 1.5 };

export function EquipmentShopChrome({
  title,
  subtitle,
  backHref,
  backLabel = "Retour",
  showBeneficiaryPicker = true,
  children,
}: {
  title: string;
  subtitle?: string;
  backHref?: string;
  backLabel?: string;
  showBeneficiaryPicker?: boolean;
  children: ReactNode;
}) {
  const theme = useTheme();
  const labeledCart = useMediaQuery(theme.breakpoints.up("sm"));
  const { user } = useAuth();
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
    applyActing,
  } = useEquipmentActing();
  const [cartOpen, setCartOpen] = useState(false);
  const cartKey = beneficiaryCartKey(acting);
  const { count } = useEquipmentCart(cartKey);

  return (
    <Container maxWidth="lg" sx={{ py: { xs: 2, md: 3 } }}>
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
      <PageHeader
        eyebrow="Boutique SQY Ping"
        title={title}
        subtitle={subtitle}
        marginBottom={2}
        actions={
          <Stack
            direction="row"
            spacing={1}
            alignItems="center"
            justifyContent={{ xs: "flex-start", sm: "flex-end" }}
            useFlexGap
            flexWrap="wrap"
          >
            <Button
              component={Link}
              href="/club/materiel/commandes"
              variant="outlined"
              startIcon={<ListAltOutlined />}
              sx={HEADER_BTN_SX}
            >
              Mes commandes
            </Button>
            {!roleReady ? (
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
            {labeledCart ? (
              <Button
                aria-label="Panier"
                color="primary"
                variant="contained"
                startIcon={
                  <Badge badgeContent={count} color="secondary">
                    <ShoppingCartOutlined />
                  </Badge>
                }
                onClick={() => setCartOpen(true)}
                sx={HEADER_BTN_SX}
              >
                Panier{count > 0 ? ` · ${count}` : ""}
              </Button>
            ) : (
              <IconButton
                component={Link}
                href="/club/materiel/panier"
                aria-label="Panier"
                color="primary"
                sx={{
                  width: 44,
                  height: 44,
                  border: 1,
                  borderColor: "primary.main",
                }}
              >
                <Badge badgeContent={count} color="secondary">
                  <ShoppingCartOutlined />
                </Badge>
              </IconButton>
            )}
          </Stack>
        }
      />
      {showBeneficiaryPicker && !linkedReady ? (
        <Box sx={{ mb: 2 }}>
          <Skeleton variant="rounded" height={88} />
        </Box>
      ) : showBeneficiaryPicker && linkedReady && staff ? (
        <Box sx={{ mb: 2 }}>
          <FilterCard marginBottom={0} cardContentSx={{ py: 1.75 }}>
            <EquipmentMemberPicker acting={acting} onChange={applyActing} />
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
      {children}
      <EquipmentCartDrawer
        open={cartOpen}
        cartKey={cartKey}
        onClose={() => setCartOpen(false)}
      />
    </Container>
  );
}
