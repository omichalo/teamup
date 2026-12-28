import type { LayoutNavigationItem } from "@/components/layout-navigation";
import { LAYOUT_NAV } from "@/components/layout-navigation";
import { USER_ROLES, type UserRole } from "@/lib/auth/roles";
import { HOME_LINK_META } from "@/lib/navigation/home-link-meta";

export const HOME_HERO_IMAGE_SRC = "/sqyping-home-hero.jpg";
export const HOME_HERO_IMAGE_ALT =
  "Joueuses et joueurs de SQY Ping — visuel du site sqyping.fr";

export type HomeLinkColor =
  "primary" | "secondary" | "success" | "info" | "warning";

export type HomeLinkCard = LayoutNavigationItem & {
  description: string;
  cta: string;
  color: HomeLinkColor;
};

export type HomeDashboardSectionId =
  | "championnat"
  | "adhesions"
  | "tresorerie"
  | "club";

export type HomeDashboardSection = {
  id: HomeDashboardSectionId;
  title: string;
  description: string;
  items: HomeLinkCard[];
};

export type RoleHomeContent = {
  eyebrow: string;
  title: string;
  subtitle: string;
  sections: HomeDashboardSection[];
};

function isLayoutNavigationItem(
  item: LayoutNavigationItem | null | undefined
): item is LayoutNavigationItem {
  return Boolean(item && typeof item.href === "string" && item.href.length > 0);
}

function toHomeLinkCard(item: LayoutNavigationItem): HomeLinkCard {
  const meta = HOME_LINK_META[item.href];
  if (!meta) {
    return {
      ...item,
      description: "",
      cta: item.label,
      color: "primary",
    };
  }
  return { ...item, ...meta };
}

function cards(
  items: Array<LayoutNavigationItem | null | undefined>
): HomeLinkCard[] {
  return items.filter(isLayoutNavigationItem).map(toHomeLinkCard);
}

function uniqueByHref(
  items: Array<LayoutNavigationItem | null | undefined>
): LayoutNavigationItem[] {
  const seen = new Set<string>();
  return items.filter(isLayoutNavigationItem).filter((item) => {
    if (seen.has(item.href)) return false;
    seen.add(item.href);
    return true;
  });
}

const TITLE = "Bienvenue sur TeamUp";

function intro(
  eyebrow: string,
  subtitle: string,
  sections: HomeDashboardSection[],
): RoleHomeContent {
  return { eyebrow, title: TITLE, subtitle, sections };
}

function playerHome(): RoleHomeContent {
  return intro(
    "Espace adhérent",
    "Vos démarches d'adhésion, vos commandes de matériel et vos idées, au même endroit.",
    [
      {
        id: "adhesions",
        title: "Adhésions",
        description: "Créer un dossier et suivre ceux déjà transmis au club.",
        items: cards([
          LAYOUT_NAV.nouvelleAdhesion,
          LAYOUT_NAV.mesDossiers,
          LAYOUT_NAV.maFiche,
          LAYOUT_NAV.mesNotesDeFrais,
        ]),
      },
      {
        id: "club",
        title: "Vie du club",
        description: "Commander du matériel, suivre vos commandes et proposer une idée.",
        items: cards([
          LAYOUT_NAV.boutiqueMateriel,
          LAYOUT_NAV.mesCommandesMateriel,
          LAYOUT_NAV.boiteIdees,
        ]),
      },
    ],
  );
}

function boardMemberHome(): RoleHomeContent {
  return intro(
    "Espace membre du bureau",
    "Même parcours qu'un adhérent, avec le tableau des dossiers et le pointage des entraînements.",
    [
      {
        id: "adhesions",
        title: "Adhésions",
        description: "Vos dossiers et la vue d'ensemble du club.",
        items: cards([
          LAYOUT_NAV.tableauAdhesions,
          LAYOUT_NAV.statistiquesAdherents,
          LAYOUT_NAV.nouvelleAdhesion,
          LAYOUT_NAV.mesDossiers,
          LAYOUT_NAV.maFiche,
          LAYOUT_NAV.mesNotesDeFrais,
        ]),
      },
      {
        id: "club",
        title: "Vie du club",
        description:
          "Présences, stages, matériel et idées pour le club.",
        items: cards([
          LAYOUT_NAV.presences,
          LAYOUT_NAV.creneaux,
          LAYOUT_NAV.presencesEssais,
          LAYOUT_NAV.stages,
          LAYOUT_NAV.boutiqueMateriel,
          LAYOUT_NAV.mesCommandesMateriel,
          LAYOUT_NAV.boiteIdees,
        ]),
      },
    ],
  );
}

function assistantSecretaryHome(): RoleHomeContent {
  return intro(
    "Espace secrétaire adjoint",
    "Vos dossiers, plus l'aide au secrétariat : tableau des adhésions et licences.",
    [
      {
        id: "adhesions",
        title: "Adhésions",
        description:
          "Consultation des dossiers du club et suivi de vos propres inscriptions.",
        items: cards([
          LAYOUT_NAV.tableauAdhesions,
          LAYOUT_NAV.statistiquesAdherents,
          LAYOUT_NAV.validationsLicence,
          LAYOUT_NAV.matchsHorsInscription,
          LAYOUT_NAV.nouvelleAdhesion,
          LAYOUT_NAV.mesDossiers,
          LAYOUT_NAV.maFiche,
          LAYOUT_NAV.mesNotesDeFrais,
        ]),
      },
      {
        id: "club",
        title: "Vie du club",
        description: "Consulter les stages, commander du matériel et proposer une idée.",
        items: cards([
          LAYOUT_NAV.stages,
          LAYOUT_NAV.boutiqueMateriel,
          LAYOUT_NAV.mesCommandesMateriel,
          LAYOUT_NAV.boiteIdees,
        ]),
      },
    ],
  );
}

function coachHome(): RoleHomeContent {
  return intro(
    "Espace coach",
    "Préparez le championnat, consultez les adhésions et suivez le matériel du club.",
    [
      {
        id: "championnat",
        title: "Championnat",
        description: "Compositions, disponibilités et suivi des équipes.",
        items: cards([
          LAYOUT_NAV.compositions,
          LAYOUT_NAV.disponibilites,
          LAYOUT_NAV.joueurs,
          LAYOUT_NAV.equipes,
          LAYOUT_NAV.modelesComposition,
          LAYOUT_NAV.matchsHorsInscription,
        ]),
      },
      {
        id: "adhesions",
        title: "Adhésions",
        description: "Vue d'ensemble des dossiers et vos propres inscriptions.",
        items: cards([
          LAYOUT_NAV.tableauAdhesions,
          LAYOUT_NAV.statistiquesAdherents,
          LAYOUT_NAV.nouvelleAdhesion,
          LAYOUT_NAV.mesDossiers,
          LAYOUT_NAV.maFiche,
          LAYOUT_NAV.mesNotesDeFrais,
        ]),
      },
      {
        id: "club",
        title: "Vie du club",
        description:
          "Présences, matériel à préparer et remontées sur l'application.",
        items: cards([
          LAYOUT_NAV.presences,
          LAYOUT_NAV.creneaux,
          LAYOUT_NAV.stages,
          LAYOUT_NAV.boutiqueMateriel,
          LAYOUT_NAV.mesCommandesMateriel,
          LAYOUT_NAV.materielGestion,
          LAYOUT_NAV.boiteIdees,
        ]).map((item) =>
          item.href === "/club/materiel/gestion"
            ? {
                ...item,
                description:
                  "Préparer les commandes, commander le matériel manquant, puis remettre au gymnase.",
              }
            : item
        ),
      },
    ],
  );
}

function treasurerHome(): RoleHomeContent {
  return intro(
    "Espace trésorerie",
    "Validez les notes de frais, suivez les impayés matériel, puis exportez pour la comptabilité.",
    [
      {
        id: "tresorerie",
        title: "Notes de frais",
        description: "File de validation, remboursements et vos propres notes.",
        items: cards([
          LAYOUT_NAV.notesDeFraisGestion,
          LAYOUT_NAV.mesNotesDeFrais,
          LAYOUT_NAV.mesDossiers,
          LAYOUT_NAV.maFiche,
          LAYOUT_NAV.nouvelleAdhesion,
        ]),
      },
      {
        id: "club",
        title: "Vie du club",
        description: "Impayés matériel, commandes et idées pour le club.",
        items: cards([
          LAYOUT_NAV.materielGestion,
          LAYOUT_NAV.boutiqueMateriel,
          LAYOUT_NAV.mesCommandesMateriel,
          LAYOUT_NAV.boiteIdees,
        ]).map((item) =>
          item.href === "/club/materiel/gestion"
            ? {
                ...item,
                description:
                  "Relancer les impayés matériel et enregistrer les règlements.",
              }
            : item
        ),
      },
    ],
  );
}

function secretaryHome(): RoleHomeContent {
  return intro(
    "Espace secrétariat",
    "Validez les dossiers, suivez les licences et pilotez les campagnes d'adhésion.",
    [
      {
        id: "adhesions",
        title: "Adhésions",
        description: "Traitement des dossiers, tableau, tarifs et licences.",
        items: cards(
          uniqueByHref([
            LAYOUT_NAV.dossiersAValider,
            LAYOUT_NAV.tableauAdhesions,
            LAYOUT_NAV.statistiquesAdherents,
            LAYOUT_NAV.campagnesTarifs,
            LAYOUT_NAV.exportComptable,
            LAYOUT_NAV.nouvelleAdhesion,
            LAYOUT_NAV.validationsLicence,
            LAYOUT_NAV.matchsHorsInscription,
            LAYOUT_NAV.mesDossiers,
            LAYOUT_NAV.maFiche,
            LAYOUT_NAV.mesNotesDeFrais,
          ]),
        ),
      },
      {
        id: "club",
        title: "Vie du club",
        description:
          "Présences, essais, matériel et remontées sur l'application.",
        items: cards([
          LAYOUT_NAV.presences,
          LAYOUT_NAV.creneaux,
          LAYOUT_NAV.stages,
          LAYOUT_NAV.presencesEssais,
          LAYOUT_NAV.boutiqueMateriel,
          LAYOUT_NAV.mesCommandesMateriel,
          LAYOUT_NAV.materielGestion,
          LAYOUT_NAV.boiteIdees,
        ]),
      },
    ],
  );
}

function adminHome(): RoleHomeContent {
  return intro(
    "Espace administration",
    "Pilotez le championnat, les adhésions et les accès depuis un même accueil.",
    [
      {
        id: "championnat",
        title: "Championnat",
        description: "Compositions, disponibilités et suivi des équipes.",
        items: cards([
          LAYOUT_NAV.compositions,
          LAYOUT_NAV.disponibilites,
          LAYOUT_NAV.joueurs,
          LAYOUT_NAV.equipes,
          LAYOUT_NAV.modelesComposition,
        ]),
      },
      {
        id: "adhesions",
        title: "Adhésions",
        description: "Validation, tableau, tarifs, saisie et licences.",
        items: cards(
          uniqueByHref([
            LAYOUT_NAV.dossiersAValider,
            LAYOUT_NAV.tableauAdhesions,
            LAYOUT_NAV.statistiquesAdherents,
            LAYOUT_NAV.campagnesTarifs,
            LAYOUT_NAV.exportComptable,
            LAYOUT_NAV.nouvelleAdhesion,
            LAYOUT_NAV.validationsLicence,
            LAYOUT_NAV.matchsHorsInscription,
            LAYOUT_NAV.mesDossiers,
            LAYOUT_NAV.maFiche,
            LAYOUT_NAV.mesNotesDeFrais,
            LAYOUT_NAV.notesDeFraisGestion,
          ]),
        ),
      },
      {
        id: "club",
        title: "Vie du club",
        description: "Présences, matériel, administration et remontées.",
        items: cards([
          LAYOUT_NAV.presences,
          LAYOUT_NAV.creneaux,
          LAYOUT_NAV.stages,
          LAYOUT_NAV.presencesEssais,
          LAYOUT_NAV.boutiqueMateriel,
          LAYOUT_NAV.mesCommandesMateriel,
          LAYOUT_NAV.materielGestion,
          LAYOUT_NAV.administration,
          LAYOUT_NAV.boiteIdees,
        ]),
      },
    ],
  );
}

export function buildRoleHomeContent(role: UserRole): RoleHomeContent {
  switch (role) {
    case USER_ROLES.ADMIN:
      return adminHome();
    case USER_ROLES.SECRETARY:
      return secretaryHome();
    case USER_ROLES.ASSISTANT_SECRETARY:
      return assistantSecretaryHome();
    case USER_ROLES.BOARD_MEMBER:
      return boardMemberHome();
    case USER_ROLES.TREASURER:
      return treasurerHome();
    case USER_ROLES.COACH:
      return coachHome();
    case USER_ROLES.PLAYER:
      return playerHome();
  }
}

export function listHomeCardHrefs(content: RoleHomeContent): string[] {
  return content.sections.flatMap((section) =>
    section.items.map((item) => item.href),
  );
}
