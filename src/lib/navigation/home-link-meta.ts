import type { HomeLinkColor } from "@/lib/navigation/home-content";

export const HOME_LINK_META: Record<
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
  "/club/materiel": {
    description: "Commander du matériel au tarif club, à retirer au gymnase choisi.",
    cta: "Ouvrir la boutique",
    color: "primary",
  },
  "/club/materiel/commandes": {
    description: "Suivre la préparation, le retrait et le règlement de vos commandes.",
    cta: "Voir mes commandes",
    color: "primary",
  },
  "/club/materiel/gestion": {
    description:
      "Préparer les commandes, suivre le catalogue, le stock et les encaissements.",
    cta: "Ouvrir la gestion",
    color: "secondary",
  },
};

