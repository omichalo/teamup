import {
  buildLayoutAccountMenuItems,
  buildLayoutNavigation,
} from "@/components/layout-navigation";
import {
  isNavItemActive,
  resolveLayoutHomeHref,
} from "@/components/layout-nav-utils";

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
      "/club/materiel",
      "/club/materiel/commandes",
      "/club/notes-de-frais",
      "/club/idees",
    ]);
    expect(nav.primary.map((item) => item.label)).toEqual([
      "Accueil",
      "Nouvelle adhésion",
      "Mes dossiers",
      "Ma fiche",
      "Boutique",
      "Mes commandes",
      "Mes notes de frais",
      "Boîte à idées",
    ]);
    expect(nav.groups).toHaveLength(0);
  });

  it("groups spreadsheet for board-like player access", () => {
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
      "/club/materiel",
      "/club/materiel/commandes",
      "/club/notes-de-frais",
      "/club/idees",
    ]);
    expect(nav.groups.map((group) => group.id)).toEqual(["adhesions"]);
    expect(nav.groups[0]?.items.map((item) => item.href)).toEqual([
      "/club/adhesions-tableau",
      "/club/statistiques-adherents",
    ]);
  });

  it("groups attendance pages for board members", () => {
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
      "/club/materiel",
      "/club/materiel/commandes",
      "/club/notes-de-frais",
      "/club/idees",
    ]);
    expect(nav.groups.map((group) => group.id)).toEqual(["adhesions", "club"]);
    expect(nav.groups[1]?.items.map((item) => item.href)).toEqual([
      "/club/presences",
      "/club/creneaux",
      "/club/presences/essais",
      "/club/stages",
    ]);
  });

  it("groups license tools for assistant secretary", () => {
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
      "/club/materiel",
      "/club/materiel/commandes",
      "/club/notes-de-frais",
      "/club/idees",
    ]);
    expect(nav.groups.map((group) => group.id)).toEqual(["adhesions", "club"]);
    expect(nav.groups[0]?.items.map((item) => item.href)).toEqual([
      "/club/adhesions-tableau",
      "/club/statistiques-adherents",
      "/club/validations-licence",
      "/club/matchs-hors-inscription",
    ]);
    expect(nav.groups[1]?.items.map((item) => item.href)).toEqual([
      "/club/stages",
    ]);
  });

  it("keeps secretary primary short with adhesions and club groups", () => {
    const nav = buildLayoutNavigation({ ...base, isSecretary: true });
    expect(nav.primary.map((item) => item.href)).toEqual([
      "/",
      "/club/demandes-adhesion",
      "/club/notes-de-frais",
      "/club/idees",
    ]);
    expect(nav.groups.map((group) => group.id)).toEqual(["adhesions", "club"]);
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
    expect(nav.groups[0]?.items.map((item) => item.label)).toContain(
      "Nouvelle adhésion",
    );
    expect(nav.groups[1]?.items.map((item) => item.href)).toEqual([
      "/club/presences",
      "/club/creneaux",
      "/club/stages",
      "/club/materiel",
      "/club/materiel/commandes",
      "/club/materiel/gestion",
    ]);
  });

  it("keeps coach primary short with championnat, adhesions and club groups", () => {
    const nav = buildLayoutNavigation(base);
    expect(nav.primary.map((item) => item.href)).toEqual([
      "/",
      "/disponibilites",
      "/club/notes-de-frais",
      "/club/idees",
    ]);
    expect(nav.groups.map((group) => group.id)).toEqual([
      "championnat",
      "adhesions",
      "club",
    ]);
    expect(nav.groups[0]?.items.map((item) => item.href)).toEqual([
      "/joueurs",
      "/equipes",
      "/compositions",
      "/compositions/defaults",
      "/club/matchs-hors-inscription",
    ]);
    expect(nav.groups[1]?.items.map((item) => item.href)).toEqual([
      "/club/adhesions-tableau",
      "/club/statistiques-adherents",
    ]);
    expect(nav.groups[2]?.items.map((item) => item.href)).toEqual([
      "/club/presences",
      "/club/creneaux",
      "/club/stages",
      "/club/materiel",
      "/club/materiel/commandes",
      "/club/materiel/gestion",
    ]);
  });

  it("splits admin navigation across primary and three groups", () => {
    const nav = buildLayoutNavigation({ ...base, isAdmin: true });
    expect(nav.primary.map((item) => item.href)).toEqual([
      "/",
      "/club/demandes-adhesion",
      "/club/notes-de-frais/gestion",
      "/club/idees",
      "/admin",
    ]);
    expect(nav.primary.map((item) => item.label)).toEqual([
      "Accueil",
      "Dossiers à valider",
      "Notes à traiter",
      "Boîte à idées",
      "Administration",
    ]);
    expect(nav.groups.map((group) => group.id)).toEqual([
      "championnat",
      "adhesions",
      "club",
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
      "/club/parametrage-inscription",
      "/club/export-comptable",
      "/club/inscription",
      "/club/validations-licence",
      "/club/matchs-hors-inscription",
      "/club/notes-de-frais",
    ]);
    expect(nav.groups[2]?.items.map((item) => item.href)).toEqual([
      "/club/presences",
      "/club/creneaux",
      "/club/stages",
      "/club/presences/essais",
      "/club/materiel",
      "/club/materiel/commandes",
      "/club/materiel/gestion",
    ]);
  });

  it("exposes expense management for treasurer", () => {
    const nav = buildLayoutNavigation({ ...base, isTreasurer: true });
    expect(nav.primary.map((item) => item.href)).toEqual([
      "/",
      "/club/notes-de-frais/gestion",
      "/club/materiel/gestion",
      "/club/materiel",
      "/club/materiel/commandes",
      "/club/notes-de-frais",
      "/club/idees",
    ]);
    expect(nav.primary.map((item) => item.label)).toEqual([
      "Accueil",
      "Notes à traiter",
      "Gestion matériel",
      "Boutique",
      "Mes commandes",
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

  it("keeps personal links in account menu for coach without duplicating primary", () => {
    expect(buildLayoutAccountMenuItems(base).map((item) => item.href)).toEqual([
      "/club/mes-inscriptions",
      "/club/ma-fiche",
      "/club/inscription",
    ]);
  });

  it("omits hrefs already in admin navigation from account menu", () => {
    expect(
      buildLayoutAccountMenuItems({ ...base, isAdmin: true }).map(
        (item) => item.href,
      ),
    ).toEqual(["/club/mes-inscriptions", "/club/ma-fiche"]);
  });

  it("omits account menu when treasurer personal links live in Adhésions", () => {
    expect(
      buildLayoutAccountMenuItems({ ...base, isTreasurer: true }).map(
        (item) => item.href,
      ),
    ).toEqual([]);
  });
});

describe("isNavItemActive", () => {
  const expenseHrefs = [
    "/club/notes-de-frais",
    "/club/notes-de-frais/gestion",
  ];
  const compositionHrefs = ["/compositions", "/compositions/defaults"];

  it("prefers the longest matching href among siblings", () => {
    expect(
      isNavItemActive(
        "/club/notes-de-frais/gestion",
        "/club/notes-de-frais",
        expenseHrefs,
      ),
    ).toBe(false);
    expect(
      isNavItemActive(
        "/club/notes-de-frais/gestion",
        "/club/notes-de-frais/gestion",
        expenseHrefs,
      ),
    ).toBe(true);
    expect(
      isNavItemActive(
        "/compositions/defaults",
        "/compositions",
        compositionHrefs,
      ),
    ).toBe(false);
    expect(
      isNavItemActive(
        "/compositions/defaults",
        "/compositions/defaults",
        compositionHrefs,
      ),
    ).toBe(true);
  });

  it("keeps boutique, commandes and gestion matériel distinct", () => {
    const materielHrefs = [
      "/club/materiel",
      "/club/materiel/commandes",
      "/club/materiel/gestion",
    ];
    expect(
      isNavItemActive("/club/materiel/commandes", "/club/materiel", materielHrefs),
    ).toBe(false);
    expect(
      isNavItemActive(
        "/club/materiel/commandes/abc",
        "/club/materiel/commandes",
        materielHrefs,
      ),
    ).toBe(true);
    expect(
      isNavItemActive("/club/materiel/gestion", "/club/materiel", materielHrefs),
    ).toBe(false);
    expect(
      isNavItemActive(
        "/club/materiel/nuzn-48",
        "/club/materiel",
        materielHrefs,
      ),
    ).toBe(true);
  });
});

describe("resolveLayoutHomeHref", () => {
  it("routes each role to its home", () => {
    expect(resolveLayoutHomeHref({ isPlayerLike: true })).toBe("/joueur");
    expect(resolveLayoutHomeHref({ isPlayerLike: false })).toBe("/");
  });
});
