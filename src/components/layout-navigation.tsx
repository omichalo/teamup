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
  Person,
  PersonSearch,
  PlaylistAddCheck,
  Preview,
  RateReview,
  ReceiptLong,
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

export type LayoutNavGroupId = "championnat" | "adhesions";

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
  apercuFormulaire: {
    label: "Saisir une adhésion",
    href: "/club/inscription",
    icon: <Preview />,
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
} as const satisfies Record<string, LayoutNavigationItem>;

export const LAYOUT_NAV = NAV;

type LayoutNavOptions = {
  hasUser: boolean;
  isAdmin: boolean;
  isPlayerLike: boolean;
  isAssistantSecretary: boolean;
  isSecretary: boolean;
  isBoardMember: boolean;
  isTreasurer: boolean;
  canAccessSpreadsheet: boolean;
};

export function hasLayoutNavigation(nav: LayoutNavigationStructure): boolean {
  return (
    nav.primary.length > 0 || nav.groups.some((group) => group.items.length > 0)
  );
}

export function buildLayoutAccountMenuItems(
  options: LayoutNavOptions,
): LayoutNavigationItem[] {
  const { hasUser, isAdmin, isPlayerLike, isSecretary, isTreasurer } = options;
  if (!hasUser || isPlayerLike) {
    return [];
  }

  if (isAdmin) {
    return [NAV.mesDossiers, NAV.maFiche, NAV.mesNotesDeFrais];
  }

  if (isTreasurer) {
    return [NAV.mesDossiers, NAV.maFiche, NAV.mesNotesDeFrais, NAV.nouvelleAdhesion];
  }

  if (isSecretary) {
    return [NAV.mesDossiers, NAV.maFiche, NAV.mesNotesDeFrais, NAV.nouvelleAdhesion];
  }

  return [NAV.mesDossiers, NAV.maFiche, NAV.mesNotesDeFrais, NAV.nouvelleAdhesion];
}

export function buildLayoutNavigation(
  options: LayoutNavOptions,
): LayoutNavigationStructure {
  const {
    hasUser,
    isAdmin,
    isPlayerLike,
    isAssistantSecretary,
    isSecretary,
    isBoardMember,
    isTreasurer,
    canAccessSpreadsheet,
  } = options;
  if (!hasUser) {
    return { primary: [], groups: [] };
  }

  if (isPlayerLike) {
    const primary: LayoutNavigationItem[] = [
      NAV.accueil,
      NAV.nouvelleAdhesion,
      NAV.mesDossiers,
      NAV.maFiche,
      NAV.mesNotesDeFrais,
    ];
    if (canAccessSpreadsheet) {
      primary.push(NAV.tableauAdhesions, NAV.statistiquesAdherents);
    }
    if (isBoardMember) {
      primary.push(NAV.presences, NAV.creneaux, NAV.presencesEssais, NAV.stages);
    }
    if (isAssistantSecretary) {
      primary.push(NAV.validationsLicence, NAV.matchsHorsInscription, NAV.stages);
    }
    primary.push(NAV.boiteIdees);
    return { primary, groups: [] };
  }

  if (isTreasurer) {
    return {
      primary: [
        NAV.accueilStaff,
        NAV.notesDeFraisGestion,
        NAV.mesNotesDeFrais,
        NAV.boiteIdees,
      ],
      groups: [
        {
          id: "adhesions",
          label: "Adhésions",
          items: [NAV.mesDossiers, NAV.maFiche, NAV.nouvelleAdhesion],
        },
      ],
    };
  }

  if (isSecretary) {
    return {
      primary: [
        NAV.accueilStaff,
        NAV.dossiersAValider,
        NAV.presences,
        NAV.creneaux,
        NAV.stages,
        NAV.mesNotesDeFrais,
        NAV.boiteIdees,
      ],
      groups: [
        {
          id: "adhesions",
          label: "Adhésions",
          items: [
            NAV.tableauAdhesions,
            NAV.statistiquesAdherents,
            NAV.presencesEssais,
            NAV.campagnesTarifs,
            NAV.exportComptable,
            NAV.apercuFormulaire,
            NAV.validationsLicence,
            NAV.matchsHorsInscription,
          ],
        },
      ],
    };
  }

  if (isAdmin) {
    return {
      primary: [
        NAV.accueilStaff,
        NAV.dossiersAValider,
        NAV.notesDeFraisGestion,
        NAV.mesNotesDeFrais,
        NAV.boiteIdees,
        NAV.administration,
      ],
      groups: [
        {
          id: "championnat",
          label: "Championnat",
          items: [
            NAV.joueurs,
            NAV.equipes,
            NAV.disponibilites,
            NAV.compositions,
            NAV.modelesComposition,
          ],
        },
        {
          id: "adhesions",
          label: "Adhésions",
          items: [
            NAV.tableauAdhesions,
            NAV.statistiquesAdherents,
            NAV.presences,
            NAV.creneaux,
            NAV.stages,
            NAV.presencesEssais,
            NAV.campagnesTarifs,
            NAV.exportComptable,
            NAV.apercuFormulaire,
            NAV.validationsLicence,
            NAV.matchsHorsInscription,
          ],
        },
      ],
    };
  }

  return {
    primary: [
      NAV.accueilStaff,
      NAV.presences,
      NAV.creneaux,
      NAV.stages,
      NAV.disponibilites,
      NAV.tableauAdhesions,
      NAV.statistiquesAdherents,
      NAV.mesNotesDeFrais,
      NAV.boiteIdees,
    ],
    groups: [
      {
        id: "championnat",
        label: "Championnat",
        items: [
          NAV.joueurs,
          NAV.equipes,
          NAV.compositions,
          NAV.modelesComposition,
          NAV.matchsHorsInscription,
        ],
      },
    ],
  };
}
