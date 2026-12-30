import { expect, test } from "./test";
import { emulatorAccount, EMULATOR_PASSWORD, loginAs } from "./helpers";

test("un admin se connecte sans Gmail", async ({ page }) => {
  await loginAs(page, "admin");
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
});

test("un mot de passe invalide reste sur la connexion", async ({ page }) => {
  const account = emulatorAccount("player");
  await page.goto("/login");
  await page.getByLabel("Email").fill(account.email);
  await page
    .getByRole("textbox", { name: "Mot de passe" })
    .fill(`${EMULATOR_PASSWORD}-wrong`);
  await page.getByRole("button", { name: "Se connecter" }).click();
  await expect(
    page.getByRole("alert").filter({ hasText: "Email ou mot de passe" })
  ).toBeVisible();
  await expect(page).toHaveURL(/\/login/);
});
