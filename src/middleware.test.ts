/** @jest-environment node */
import { NextRequest } from "next/server";
import { adminAuth } from "@/lib/firebase-admin";
import { middleware } from "./middleware";

jest.mock("@/lib/firebase-admin", () => ({
  adminAuth: { verifySessionCookie: jest.fn() },
}));

const verify = jest.mocked(adminAuth.verifySessionCookie);
function request(path: string, session?: string) {
  return new NextRequest(new URL(path, "https://teamup.test"), {
    headers: session ? { cookie: `__session=${session}` } : undefined,
  });
}
function session(role: string, verified = true) {
  verify.mockResolvedValue({ role, email_verified: verified } as Awaited<
    ReturnType<typeof verify>
  >);
}

describe("page middleware — session et rôles", () => {
  beforeEach(() => verify.mockReset());

  test.each([
    "/",
    "/dashboard",
    "/admin",
    "/swagger",
    "/compositions",
    "/disponibilites",
    "/equipes",
    "/joueurs",
    "/joueurs-firestore",
    "/joueur",
    "/settings",
    "/club/materiel/gestion",
    "/club/materiel/commandes",
    "/club/materiel/commande/123",
  ])("%s redirige côté serveur avant le rendu sans session", async (path) => {
    const result = await middleware(request(path));
    expect(result.status).toBe(307);
    const location = new URL(result.headers.get("location")!);
    expect(location.pathname).toBe("/login");
    expect(location.searchParams.get("next")).toBe(path);
    expect(result.headers.get("cache-control")).toContain("no-store");
    expect(verify).not.toHaveBeenCalled();
  });

  test.each([
    "/login",
    "/signup",
    "/reset-password",
    "/club",
    "/club/inscription",
    "/club/materiel",
    "/club/materiel/panier",
    "/club/materiel/produit-test",
  ])(
    "%s reste public (la boutique garde sa propre barrière de mode)",
    async (path) => {
      const result = await middleware(request(path));
      expect(result.headers.get("x-middleware-next")).toBe("1");
      expect(verify).not.toHaveBeenCalled();
    },
  );

  test.each([
    "/club/mes-inscriptions?payment=success&registration=reg_1",
    "/club/mes-inscriptions?payment=cancelled&registration=reg_1",
    "/club/materiel/commandes/ord_1?payment=success",
  ])("%s laisse passer le retour Stripe sans cookie", async (path) => {
    const result = await middleware(request(path));
    expect(result.headers.get("x-middleware-next")).toBe("1");
    expect(result.headers.get("cache-control")).toContain("no-store");
    expect(verify).not.toHaveBeenCalled();
  });

  test("mes-inscriptions sans retour paiement reste protégé", async () => {
    const result = await middleware(request("/club/mes-inscriptions"));
    expect(result.status).toBe(307);
    expect(new URL(result.headers.get("location")!).pathname).toBe("/login");
  });

  test("conserve le chemin et la query dans next sans dupliquer les paramètres", async () => {
    const result = await middleware(request("/admin?tab=users"));
    const location = new URL(result.headers.get("location")!);
    expect(location.searchParams.get("next")).toBe("/admin?tab=users");
    expect(location.searchParams.has("tab")).toBe(false);
  });

  test("session invalide ou révoquée : refus", async () => {
    verify.mockRejectedValue(new Error("revoked"));
    const result = await middleware(request("/dashboard", "fixture"));
    expect(verify).toHaveBeenCalledWith("fixture", true);
    expect(new URL(result.headers.get("location")!).pathname).toBe("/login");
  });

  test("email non vérifié : refus", async () => {
    session("admin", false);
    expect((await middleware(request("/admin", "fixture"))).status).toBe(307);
  });

  test.each([
    ["admin", "/admin", null],
    ["coach", "/admin", "/"],
    ["player", "/compositions", "/joueur"],
    ["coach", "/joueurs-firestore", null],
    ["player", "/joueur", null],
    ["secretary", "/club/materiel/gestion", null],
    ["treasurer", "/club/materiel/gestion", null],
    ["coach", "/club/materiel/gestion", null],
    ["player", "/club/materiel/gestion", "/"],
    ["unknown", "/admin", "/"],
    ["player", "/club/demandes-adhesion", "/joueur"],
    ["secretary", "/club/demandes-adhesion", null],
    ["player", "/club/presences", "/joueur"],
    ["coach", "/club/presences", null],
    ["player", "/club/notes-de-frais/gestion", "/joueur"],
    ["treasurer", "/club/notes-de-frais/gestion", null],
  ])("%s sur %s", async (role, path, denied) => {
    session(role);
    const result = await middleware(request(path, "fixture"));
    if (denied) {
      expect(result.status).toBe(307);
      expect(new URL(result.headers.get("location")!).pathname).toBe(denied);
    } else {
      expect(result.headers.get("x-middleware-next")).toBe("1");
    }
    expect(result.headers.get("cache-control")).toContain("no-store");
  });
});
