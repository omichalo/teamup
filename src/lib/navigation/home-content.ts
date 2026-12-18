import type { LayoutNavigationItem } from "@/components/layout-navigation";
import { LAYOUT_NAV } from "@/components/layout-navigation";
import { USER_ROLES, type UserRole } from "@/lib/auth/roles";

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

const HOME_LINK_META: Record<
  string,
  { description: string; cta: string; color: HomeLinkColor }
> = {
  "/joueurs": {
    description: "Gérer les joueurs, participations et équipes préférées.",
    cta: "Gérer les joueurs",
    color: "primary",
  },
  "/equipes": {
    description: "Consulter les équipes, résultats et classements.",
    cta: "Voir les équipes",
    color: "secondary",
  },
  "/disponibilites": {
    description:
      "Saisir les disponibilités par journée et suivre les réponses.",
    cta: "Gérer les disponibilités",
    color: "info",
  },
  "/compositions": {
    description: "Composer les équipes en respectant les règles de brûlage.",
    cta: "Composer les équipes",
    color: "warning",
  },
  "/compositions/defaults": {
    description: "Définir la base de chaque équipe en début de phase.",
    cta: "Configurer les modèles",
    color: "success",
  },
  "/club/demandes-adhesion": {
    description: "Traiter les dossiers soumis et suivre les paiements.",
    cta: "Ouvrir les dossiers",
    color: "secondary",
  },
  "/club/adhesions-tableau": {
    description:
      "Vue d'ensemble de tous les dossiers, avec tri, filtres et export.",
    cta: "Ouvrir le tableau",
    color: "info",
  },
  "/club/statistiques-adherents": {
    description: "KPI et graphiques sur les adhérents du club (sexe, âge, section, ville…).",
    cta: "Voir les statistiques",
    color: "primary",
  },
  "/admin": {
    description: "Synchroniser les données FFTT et gérer les accès.",
    cta: "Ouvrir l'administration",
    color: "secondary",
  },
  "/club/parametrage-inscription": {
    description: "Configurer campagnes, tarifs et règles d'adhésion.",
    cta: "Configurer les campagnes",
    color: "info",
  },
  "/club/export-comptable": {
    description:
      "Générer l'export Sage (écritures, tiers, anomalies) pour la comptabilité du club.",
    cta: "Ouvrir l'export comptable",
    color: "warning",
  },
  "/club/inscription": {
    description:
      "Créer un dossier d'adhésion pour vous, un proche ou un membre du club.",
    cta: "Ouvrir le formulaire",
    color: "primary",
  },
  "/club/mes-inscriptions": {
    description: "Suivre vos propres dossiers d'adhésion.",
    cta: "Voir mes dossiers",
    color: "primary",
  },
  "/club/ma-fiche": {
    description:
      "Voir créneaux, présences et finances. En cas de plusieurs adhésions, choisissez la fiche.",
    cta: "Ouvrir ma fiche",
    color: "primary",
  },
  "/club/idees": {
    description:
      "Proposer une évolution TeamUp ou club, ou signaler un problème.",
    cta: "Ouvrir la boîte à idées",
    color: "warning",
  },
  "/club/validations-licence": {
    description: "Saisir les licences FFTT et suivre les encaissements.",
    cta: "Ouvrir l'espace licences",
    color: "success",
  },
  "/club/matchs-hors-inscription": {
    description:
      "Suivre les joueurs ayant joué sans option dossier, et ceux qui ont payé sans avoir encore joué.",
    cta: "Ouvrir le suivi",
    color: "warning",
  },
  "/club/presences": {
    description: "Pointer les présences d'entraînement et consulter les taux.",
    cta: "Ouvrir le pointage",
    color: "info",
  },
  "/club/creneaux": {
    description: "Taux de remplissage des créneaux et liste des inscrits.",
    cta: "Voir les créneaux",
    color: "info",
  },
  "/club/presences/essais": {
    description: "Relancer les personnes venues essayer un entraînement.",
    cta: "Ouvrir les essais",
    color: "warning",
  },
  "/club/stages": {
    description: "Stages de vacances : créneaux, inscrits et pointage.",
    cta: "Ouvrir les stages",
    color: "info",
  },
  "/club/notes-de-frais": {
    description: "Déclarer une note et suivre le remboursement.",
    cta: "Ouvrir mes notes",
    color: "warning",
  },
  "/club/notes-de-frais/gestion": {
    description: "Valider, payer ou refuser les notes soumises par les adhérents.",
    cta: "Ouvrir la file",
    color: "secondary",
  },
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
    "Vos démarches d'adhésion et vos idées pour le club, au même endroit.",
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
        description: "Proposer une idée ou signaler un problème.",
        items: cards([LAYOUT_NAV.boiteIdees]),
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
          "Présences aux entraînements, stages et idées pour le club.",
        items: cards([
          LAYOUT_NAV.presences,
          LAYOUT_NAV.creneaux,
          LAYOUT_NAV.presencesEssais,
          LAYOUT_NAV.stages,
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
        description: "Consulter les stages et proposer une idée.",
        items: cards([LAYOUT_NAV.stages, LAYOUT_NAV.boiteIdees]),
      },
    ],
  );
}

function coachHome(): RoleHomeContent {
  return intro(
    "Espace coach",
    "Préparez le championnat et consultez les adhésions du club.",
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
          "Présences aux entraînements et remontées sur l'application.",
        items: cards([
          LAYOUT_NAV.presences,
          LAYOUT_NAV.creneaux,
          LAYOUT_NAV.stages,
          LAYOUT_NAV.boiteIdees,
        ]),
      },
    ],
  );
}

function treasurerHome(): RoleHomeContent {
  return intro(
    "Espace trésorerie",
    "Validez et suivez les notes de frais du club, puis exportez pour la comptabilité.",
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
        description: "Proposer une idée ou signaler un problème.",
        items: cards([LAYOUT_NAV.boiteIdees]),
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
          "Présences aux entraînements et remontées sur l'application.",
        items: cards([
          LAYOUT_NAV.presences,
          LAYOUT_NAV.creneaux,
          LAYOUT_NAV.stages,
          LAYOUT_NAV.presencesEssais,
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
        description: "Présences, administration de la plateforme et remontées.",
        items: cards([
          LAYOUT_NAV.presences,
          LAYOUT_NAV.creneaux,
          LAYOUT_NAV.stages,
          LAYOUT_NAV.presencesEssais,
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
