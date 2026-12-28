"use client";

import { useEffect } from "react";
import Link from "next/link";
import { Alert, Badge, Button, Container, Tab } from "@mui/material";
import ArrowBack from "@mui/icons-material/ArrowBack";
import { PageHeader, SectionTabs, TabPanel } from "@/components/ui";
import { useEquipmentReleaseState } from "./EquipmentReleaseModeProvider";
import { useAuth } from "@/hooks/useAuth";
import {
  canRecordEquipmentPayment,
  isEquipmentStaff,
} from "@/lib/equipment/access";
import {
  EQUIPMENT_GESTION_TAB_LABELS,
  type EquipmentGestionTabId,
} from "@/lib/equipment/gestion-tabs";
import { EquipmentGestionPageSkeleton } from "./EquipmentRouteSkeletons";
import { EquipmentCatalogPanel } from "./EquipmentCatalogPanel";
import { EquipmentFulfillmentPanel } from "./EquipmentFulfillmentPanel";
import { EquipmentHandoffPanel } from "./EquipmentHandoffPanel";
import { EquipmentStockPanel } from "./EquipmentStockPanel";
import { EquipmentSupplierPanel } from "./EquipmentSupplierPanel";
import { EquipmentUnpaidPanel } from "./EquipmentUnpaidPanel";
import { useEquipmentGestionCounts } from "./useEquipmentGestionCounts";
import { useEquipmentGestionTab } from "./useEquipmentGestionTab";

const TAB_BASE = "equipment-gestion";

function isEquipmentReferentialTab(tab: EquipmentGestionTabId): boolean {
  return tab === "catalogue" || tab === "stock";
}

export function EquipmentGestionClient() {
  const { user } = useAuth();
  const { mode, status } = useEquipmentReleaseState();
  const staff = user?.role ? isEquipmentStaff(user.role) : false;
  const canPay = user?.role ? canRecordEquipmentPayment(user.role) : false;
  const subtitle = staff
    ? canPay
      ? "Préparez les commandes, commandez le matériel manquant, remettez au gymnase, puis suivez les règlements."
      : "Préparez les commandes, commandez le matériel manquant, puis remettez au gymnase."
    : "Relancez les impayés matériel et enregistrez les chèques ou espèces reçus.";
  const { tabs, tab, setTab } = useEquipmentGestionTab({ staff, canPay });
  const { counts, reloadCounts } = useEquipmentGestionCounts({
    staff,
    canPay,
    enabled: Boolean(user?.role) && mode === "open",
  });
  const tabIndex = Math.max(0, tabs.indexOf(tab));
  const firstReferential = tabs.find(isEquipmentReferentialTab);
  const hasQueueTabs = tabs.some((item) => !isEquipmentReferentialTab(item));

  useEffect(() => {
    if (!user?.role) return;
    const selected = document.getElementById(`${TAB_BASE}-tab-${tabIndex}`);
    selected?.scrollIntoView({ inline: "center", block: "nearest" });
  }, [tabIndex, tabs.length, user?.role]);

  if (!user?.role || status === "loading") {
    return <EquipmentGestionPageSkeleton />;
  }

  if (mode === "disabled") {
    return (
      <Container maxWidth="lg" sx={{ py: { xs: 2, md: 3 } }}>
        <PageHeader title="Gestion matériel" />
        <Alert severity="warning">Boutique temporairement indisponible.</Alert>
      </Container>
    );
  }

  if (mode !== "open") {
    return (
      <Container maxWidth="lg" sx={{ py: { xs: 2, md: 3 } }}>
        <PageHeader title="Gestion matériel" subtitle="Préparation de la boutique" actions={
          <Button component={Link} href="/club/materiel" variant="outlined">Aperçu boutique</Button>
        } />
        <Alert severity="info" sx={{ mb: 2 }}>
          Commandes et paiements désactivés. Préparez le catalogue avant l’ouverture.
        </Alert>
        {mode === "preparation" && staff ? <EquipmentCatalogPanel /> : null}
      </Container>
    );
  }

  return (
    <Container maxWidth="lg" sx={{ py: { xs: 2, md: 3 } }}>
      <Button
        component={Link}
        href="/club/materiel"
        startIcon={<ArrowBack />}
        sx={{ mb: 1, minHeight: 44, px: 1 }}
      >
        Boutique
      </Button>
      <PageHeader
        eyebrow="Matériel SQY Ping"
        title="Gestion matériel"
        subtitle={subtitle}
        marginBottom={2}
        actions={
          <Button
            component={Link}
            href="/club/materiel"
            variant="outlined"
            sx={{ minHeight: 44 }}
          >
            Voir la boutique
          </Button>
        }
      />
      <SectionTabs
        value={tabIndex}
        onChange={(_event, value: number) => {
          const next = tabs[value];
          if (next) setTab(next);
        }}
        variant="scrollable"
        allowScrollButtonsMobile
        marginBottom={2}
        aria-label="Files et référentiel matériel"
      >
        {tabs.map((item, index) => {
          const count = counts[item] ?? 0;
          const label = EQUIPMENT_GESTION_TAB_LABELS[item];
          const splitBefore =
            hasQueueTabs && firstReferential === item;
          return (
            <Tab
              key={item}
              id={`${TAB_BASE}-tab-${index}`}
              aria-controls={`${TAB_BASE}-tabpanel-${index}`}
              {...(splitBefore
                ? {
                    sx: {
                      ml: 1,
                      pl: 2,
                      position: "relative",
                      "&::before": {
                        content: '""',
                        position: "absolute",
                        left: 0,
                        top: "50%",
                        transform: "translateY(-50%)",
                        width: "1px",
                        height: 20,
                        bgcolor: "primary.main",
                        opacity: 0.22,
                      },
                    },
                  }
                : {})}
              label={
                count > 0 ? (
                  <Badge
                    badgeContent={count}
                    color="secondary"
                    max={99}
                    sx={{ pr: 1.25 }}
                  >
                    {label}
                  </Badge>
                ) : (
                  label
                )
              }
            />
          );
        })}
      </SectionTabs>
      {tabs.map((item, index) => (
        <TabPanel key={item} value={tabIndex} index={index} baseId={TAB_BASE}>
          {item === "preparation" ? (
            <EquipmentFulfillmentPanel
              canPay={canPay}
              onQueueChanged={reloadCounts}
            />
          ) : null}
          {item === "remise" ? (
            <EquipmentHandoffPanel
              canPay={canPay}
              onQueueChanged={reloadCounts}
            />
          ) : null}
          {item === "catalogue" ? <EquipmentCatalogPanel /> : null}
          {item === "stock" ? <EquipmentStockPanel /> : null}
          {item === "fournisseur" ? (
            <EquipmentSupplierPanel onQueueChanged={reloadCounts} />
          ) : null}
          {item === "impayes" ? (
            <EquipmentUnpaidPanel onQueueChanged={reloadCounts} />
          ) : null}
        </TabPanel>
      ))}
    </Container>
  );
}
