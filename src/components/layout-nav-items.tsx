"use client";

import type React from "react";
import {
  AccountBalance,
  AdminPanelSettings,
  Assignment,
  Event,
  EventAvailable,
  FactCheck,
  Groups,
  Home,
  HowToReg,
  Inventory2,
  ListAlt,
  Person,
  PersonSearch,
  PlaylistAddCheck,
  RateReview,
  ReceiptLong,
  ShoppingBag,
  Sports,
  TableChart,
  BarChart,
  TipsAndUpdates,
  Tune,
  VerifiedUser,
  ViewWeek,
  WarningAmber,
} from "@mui/icons-material";

export interface LayoutNavigationItem {
  label: string;
  href: string;
  icon: React.ReactNode;
}

export type LayoutNavGroupId = "championnat" | "adhesions" | "club";

export interface LayoutNavigationGroup {
  id: LayoutNavGroupId;
  label: string;
  items: LayoutNavigationItem[];
}

export interface LayoutNavigationStructure {
  primary: LayoutNavigationItem[];
  groups: LayoutNavigationGroup[];
}

const NAV = {
  accueil: { label: "Accueil", href: "/joueur", icon: <Home /> },
  accueilStaff: { label: "Accueil", href: "/", icon: <Home /> },
  nouvelleAdhesion: {
    label: "Nouvelle adhésion",
    href: "/club/inscription",
    icon: <HowToReg />,
  },
  mesDossiers: {
    label: "Mes dossiers",
    href: "/club/mes-inscriptions",
    icon: <FactCheck />,
  },
  maFiche: {
    label: "Ma fiche",
    href: "/club/ma-fiche",
    icon: <PersonSearch />,
  },
  dossiersAValider: {
    label: "Dossiers à valider",
    href: "/club/demandes-adhesion",
    icon: <RateReview />,
  },
  tableauAdhesions: {
    label: "Tableau des adhésions",
    href: "/club/adhesions-tableau",
    icon: <TableChart />,
  },
  statistiquesAdherents: {
    label: "Statistiques adhérents",
    href: "/club/statistiques-adherents",
    icon: <BarChart />,
  },
  boiteIdees: {
    label: "Boîte à idées",
    href: "/club/idees",
    icon: <TipsAndUpdates />,
  },
  campagnesTarifs: {
    label: "Campagnes & tarifs",
    href: "/club/parametrage-inscription",
    icon: <Tune />,
  },
  exportComptable: {
    label: "Export comptable",
    href: "/club/export-comptable",
    icon: <AccountBalance />,
  },
  mesNotesDeFrais: {
    label: "Mes notes de frais",
    href: "/club/notes-de-frais",
    icon: <ReceiptLong />,
  },
  notesDeFraisGestion: {
    label: "Notes à traiter",
    href: "/club/notes-de-frais/gestion",
    icon: <ReceiptLong />,
  },
  joueurs: { label: "Joueurs", href: "/joueurs", icon: <Person /> },
  equipes: { label: "Équipes", href: "/equipes", icon: <Groups /> },
  disponibilites: {
    label: "Disponibilités",
    href: "/disponibilites",
    icon: <Event />,
  },
  compositions: {
    label: "Compositions",
    href: "/compositions",
    icon: <Assignment />,
  },
  modelesComposition: {
    label: "Modèles de composition",
    href: "/compositions/defaults",
    icon: <PlaylistAddCheck />,
  },
  administration: {
    label: "Administration",
    href: "/admin",
    icon: <AdminPanelSettings />,
  },
  validationsLicence: {
    label: "Licences & encaissements",
    href: "/club/validations-licence",
    icon: <VerifiedUser />,
  },
  matchsHorsInscription: {
    label: "Suivi championnat",
    href: "/club/matchs-hors-inscription",
    icon: <WarningAmber />,
  },
  presences: {
    label: "Présences",
    href: "/club/presences",
    icon: <EventAvailable />,
  },
  creneaux: {
    label: "Créneaux",
    href: "/club/creneaux",
    icon: <ViewWeek />,
  },
  presencesEssais: {
    label: "Essais présence",
    href: "/club/presences/essais",
    icon: <HowToReg />,
  },
  stages: {
    label: "Stages",
    href: "/club/stages",
    icon: <Sports />,
  },
  boutiqueMateriel: {
    label: "Boutique",
    href: "/club/materiel",
    icon: <ShoppingBag />,
  },
  mesCommandesMateriel: {
    label: "Mes commandes",
    href: "/club/materiel/commandes",
    icon: <ListAlt />,
  },
  materielGestion: {
    label: "Gestion matériel",
    href: "/club/materiel/gestion",
    icon: <Inventory2 />,
  },
} as const satisfies Record<string, LayoutNavigationItem>;

export const LAYOUT_NAV = NAV;
