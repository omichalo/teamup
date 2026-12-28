"use client";

import {
  LAYOUT_NAV,
  type LayoutNavigationGroup,
  type LayoutNavigationItem,
  type LayoutNavigationStructure,
} from "@/components/layout-nav-items";

export type {
  LayoutNavigationGroup,
  LayoutNavigationItem,
  LayoutNavigationStructure,
  LayoutNavGroupId,
} from "@/components/layout-nav-items";

export { LAYOUT_NAV } from "@/components/layout-nav-items";

const NAV = LAYOUT_NAV;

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

function navigationHrefSet(nav: LayoutNavigationStructure): Set<string> {
  return new Set([
    ...nav.primary.map((item) => item.href),
    ...nav.groups.flatMap((group) => group.items.map((item) => item.href)),
  ]);
}

/**
 * Liens personnels (avatar / drawer « MON COMPTE »).
 * Jamais les href déjà présents en primary/groups (pas de doublon shell).
 */
export function buildLayoutAccountMenuItems(
  options: LayoutNavOptions,
): LayoutNavigationItem[] {
  const { hasUser, isPlayerLike } = options;
  if (!hasUser || isPlayerLike) {
    return [];
  }

  const navHrefs = navigationHrefSet(buildLayoutNavigation(options));
  const candidates: LayoutNavigationItem[] = [
    NAV.mesDossiers,
    NAV.maFiche,
    NAV.mesNotesDeFrais,
    NAV.nouvelleAdhesion,
  ];
  return candidates.filter((item) => !navHrefs.has(item.href));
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
      NAV.boutiqueMateriel,
      NAV.mesCommandesMateriel,
      NAV.mesNotesDeFrais,
      NAV.boiteIdees,
    ];

    const groups: LayoutNavigationGroup[] = [];

    if (canAccessSpreadsheet || isBoardMember || isAssistantSecretary) {
      const adhesionsItems: LayoutNavigationItem[] = [];
      if (canAccessSpreadsheet) {
        adhesionsItems.push(NAV.tableauAdhesions, NAV.statistiquesAdherents);
      }
      if (isAssistantSecretary) {
        adhesionsItems.push(NAV.validationsLicence, NAV.matchsHorsInscription);
      }
      if (adhesionsItems.length > 0) {
        groups.push({
          id: "adhesions",
          label: "Adhésions",
          items: adhesionsItems,
        });
      }

      const clubItems: LayoutNavigationItem[] = [];
      if (isBoardMember) {
        clubItems.push(
        NAV.presences,
        NAV.creneaux,
        NAV.presencesEssais,
        NAV.stages,
      );
      }
      if (isAssistantSecretary) {
        clubItems.push(NAV.stages);
      }
      if (clubItems.length > 0) {
        groups.push({
          id: "club",
          label: "Vie du club",
          items: clubItems,
        });
      }
    }

    return { primary, groups };
  }

  if (isTreasurer) {
    return {
      primary: [
        NAV.accueilStaff,
        NAV.notesDeFraisGestion,
        NAV.materielGestion,
        NAV.boutiqueMateriel,
        NAV.mesCommandesMateriel,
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
            NAV.nouvelleAdhesion,
            NAV.validationsLicence,
            NAV.matchsHorsInscription,
          ],
        },
        {
          id: "club",
          label: "Vie du club",
          items: [
            NAV.presences,
            NAV.creneaux,
            NAV.stages,
            NAV.boutiqueMateriel,
            NAV.mesCommandesMateriel,
            NAV.materielGestion,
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
            NAV.campagnesTarifs,
            NAV.exportComptable,
            NAV.nouvelleAdhesion,
            NAV.validationsLicence,
            NAV.matchsHorsInscription,
            NAV.mesNotesDeFrais,
          ],
        },
        {
          id: "club",
          label: "Vie du club",
          items: [
            NAV.presences,
            NAV.creneaux,
            NAV.stages,
            NAV.presencesEssais,
            NAV.boutiqueMateriel,
            NAV.mesCommandesMateriel,
            NAV.materielGestion,
          ],
        },
      ],
    };
  }

  return {
    primary: [
      NAV.accueilStaff,
      NAV.disponibilites,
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
      {
        id: "adhesions",
        label: "Adhésions",
        items: [NAV.tableauAdhesions, NAV.statistiquesAdherents],
      },
      {
        id: "club",
        label: "Vie du club",
        items: [
          NAV.presences,
          NAV.creneaux,
          NAV.stages,
          NAV.boutiqueMateriel,
          NAV.mesCommandesMateriel,
          NAV.materielGestion,
        ],
      },
    ],
  };
}
