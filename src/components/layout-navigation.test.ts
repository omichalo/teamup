import {
  buildLayoutAccountMenuItems,
  buildLayoutNavigation,
} from "@/components/layout-navigation";
import { resolveLayoutHomeHref } from "@/components/layout-nav-utils";

describe("buildLayoutNavigation", () => {
  const base = {
    hasUser: true,
    isAdmin: false,
    isPlayerLike: false,
    isAssistantSecretary: false,
    isSecretary: false,
    isBoardMember: false,
    isTreasurer: false,
    canAccessSpreadsheet: false,
  };

  it("returns player primary links with updated labels", () => {
    const nav = buildLayoutNavigation({ ...base, isPlayerLike: true });
    expect(nav.primary.map((item) => item.href)).toEqual([
      "/joueur",
      "/club/inscription",
      "/club/mes-inscriptions",
      "/club/ma-fiche",
      "/club/notes-de-frais",
      "/club/idees",
    ]);
    expect(nav.primary.map((item) => item.label)).toEqual([
      "Accueil",
      "Nouvelle adhésion",
      "Mes dossiers",
      "Ma fiche",
      "Mes notes de frais",
      "Boîte à idées",
    ]);
    expect(nav.groups).toHaveLength(0);
  });

  it("adds spreadsheet only for board-like player access", () => {
    const nav = buildLayoutNavigation({
      ...base,
      isPlayerLike: true,
      canAccessSpreadsheet: true,
    });
    expect(nav.primary.map((item) => item.href)).toEqual([
      "/joueur",
      "/club/inscription",
      "/club/mes-inscriptions",
      "/club/ma-fiche",
      "/club/notes-de-frais",
      "/club/adhesions-tableau",
      "/club/statistiques-adherents",
      "/club/idees",
    ]);
  });

  it("adds attendance pages for board members", () => {
    const nav = buildLayoutNavigation({
      ...base,
      isPlayerLike: true,
      isBoardMember: true,
      canAccessSpreadsheet: true,
    });
    expect(nav.primary.map((item) => item.href)).toEqual([
      "/joueur",
      "/club/inscription",
      "/club/mes-inscriptions",
      "/club/ma-fiche",
      "/club/notes-de-frais",
      "/club/adhesions-tableau",
      "/club/statistiques-adherents",
      "/club/presences",
      "/club/creneaux",
      "/club/presences/essais",
      "/club/stages",
      "/club/idees",
    ]);
  });

  it("adds license validation page for assistant secretary", () => {
    const nav = buildLayoutNavigation({
      ...base,
      isPlayerLike: true,
      isAssistantSecretary: true,
      canAccessSpreadsheet: true,
    });
    expect(nav.primary.map((item) => item.href)).toEqual([
      "/joueur",
      "/club/inscription",
      "/club/mes-inscriptions",
      "/club/ma-fiche",
      "/club/notes-de-frais",
      "/club/adhesions-tableau",
      "/club/statistiques-adherents",
      "/club/validations-licence",
      "/club/matchs-hors-inscription",
      "/club/stages",
      "/club/idees",
    ]);
  });

  it("keeps secretary work in primary and adhesions in group", () => {
    const nav = buildLayoutNavigation({ ...base, isSecretary: true });
    expect(nav.primary.map((item) => item.href)).toEqual([
      "/",
      "/club/demandes-adhesion",
      "/club/presences",
      "/club/creneaux",
      "/club/stages",
      "/club/notes-de-frais",
      "/club/idees",
    ]);
    expect(nav.groups).toHaveLength(1);
    expect(nav.groups[0]?.id).toBe("adhesions");
    expect(nav.groups[0]?.label).toBe("Adhésions");
    expect(nav.groups[0]?.items.map((item) => item.href)).toEqual([
      "/club/adhesions-tableau",
      "/club/statistiques-adherents",
      "/club/presences/essais",
      "/club/parametrage-inscription",
      "/club/export-comptable",
      "/club/inscription",
      "/club/validations-licence",
      "/club/matchs-hors-inscription",
    ]);
  });

  it("prioritizes disponibilites for coach and keeps compositions in championnat", () => {
    const nav = buildLayoutNavigation(base);
    expect(nav.primary.map((item) => item.href)).toEqual([
      "/",
      "/club/presences",
      "/club/creneaux",
      "/club/stages",
      "/disponibilites",
      "/club/adhesions-tableau",
      "/club/statistiques-adherents",
      "/club/notes-de-frais",
      "/club/idees",
    ]);
    expect(nav.groups.map((group) => group.id)).toEqual(["championnat"]);
    expect(nav.groups[0]?.items.map((item) => item.href)).toEqual([
      "/joueurs",
      "/equipes",
      "/compositions",
      "/compositions/defaults",
      "/club/matchs-hors-inscription",
    ]);
  });

  it("splits admin navigation across primary and two groups", () => {
    const nav = buildLayoutNavigation({ ...base, isAdmin: true });
    expect(nav.primary.map((item) => item.href)).toEqual([
      "/",
      "/club/demandes-adhesion",
      "/club/notes-de-frais/gestion",
      "/club/notes-de-frais",
      "/club/idees",
      "/admin",
    ]);
    expect(nav.primary.map((item) => item.label)).toEqual([
      "Accueil",
      "Dossiers à valider",
      "Notes à traiter",
      "Mes notes de frais",
      "Boîte à idées",
      "Administration",
    ]);
    expect(nav.groups.map((group) => group.id)).toEqual([
      "championnat",
      "adhesions",
    ]);
    expect(nav.groups[0]?.items.map((item) => item.href)).toEqual([
      "/joueurs",
      "/equipes",
      "/disponibilites",
      "/compositions",
      "/compositions/defaults",
    ]);
    expect(nav.groups[1]?.items.map((item) => item.href)).toEqual([
      "/club/adhesions-tableau",
      "/club/statistiques-adherents",
      "/club/presences",
      "/club/creneaux",
      "/club/stages",
      "/club/presences/essais",
      "/club/parametrage-inscription",
      "/club/export-comptable",
      "/club/inscription",
      "/club/validations-licence",
      "/club/matchs-hors-inscription",
    ]);
  });

  it("exposes expense management for treasurer", () => {
    const nav = buildLayoutNavigation({ ...base, isTreasurer: true });
    expect(nav.primary.map((item) => item.href)).toEqual([
      "/",
      "/club/notes-de-frais/gestion",
      "/club/notes-de-frais",
      "/club/idees",
    ]);
    expect(nav.primary.map((item) => item.label)).toEqual([
      "Accueil",
      "Notes à traiter",
      "Mes notes de frais",
      "Boîte à idées",
    ]);
  });
});

describe("buildLayoutAccountMenuItems", () => {
  const base = {
    hasUser: true,
    isAdmin: false,
    isPlayerLike: false,
    isAssistantSecretary: false,
    isSecretary: false,
    isBoardMember: false,
    isTreasurer: false,
    canAccessSpreadsheet: false,
  };

  it("returns no account menu for player-like roles", () => {
    expect(
      buildLayoutAccountMenuItems({ ...base, isPlayerLike: true }).map(
        (item) => item.href,
      ),
    ).toEqual([]);
  });

  it("moves personal links to account menu for coach", () => {
    expect(buildLayoutAccountMenuItems(base).map((item) => item.href)).toEqual([
      "/club/mes-inscriptions",
      "/club/ma-fiche",
      "/club/notes-de-frais",
      "/club/inscription",
    ]);
  });

  it("omits new adhesion for admin account menu", () => {
    expect(
      buildLayoutAccountMenuItems({ ...base, isAdmin: true }).map(
        (item) => item.href,
      ),
    ).toEqual(["/club/mes-inscriptions", "/club/ma-fiche", "/club/notes-de-frais"]);
  });
});

describe("resolveLayoutHomeHref", () => {
  it("routes each role to its home", () => {
    expect(resolveLayoutHomeHref({ isPlayerLike: true })).toBe("/joueur");
    expect(resolveLayoutHomeHref({ isPlayerLike: false })).toBe("/");
  });
});
