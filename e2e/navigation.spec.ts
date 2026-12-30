import { expect, test } from "./test";
import { loginAs } from "./helpers";

test("la boutique publique et la connexion restent accessibles", async ({
  page,
}) => {
  await page.goto("/login");
  await expect(page.getByRole("button", { name: "Se connecter" })).toBeVisible();
  await page.goto("/club/materiel");
  await expect(
    page.getByRole("heading", {
      name: "Le matériel SQY Ping, au tarif adhérent.",
    })
  ).toBeVisible();
});

test("un coach navigue vers Joueurs", async ({ page, isMobile }) => {
  await loginAs(page, "coach");
  if (isMobile) {
    await page.getByRole("button", { name: "Ouvrir le menu de navigation" }).click();
  }
  await page.getByRole("link", { name: "Joueurs" }).click();
  await expect(page).toHaveURL(/\/joueurs/);
});
