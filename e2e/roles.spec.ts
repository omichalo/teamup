import { expect, test } from "./test";
import { loginAs } from "./helpers";

test("un joueur n’accède pas à l’administration", async ({ page }) => {
  await loginAs(page, "player");
  await expect(page).toHaveURL(/\/joueur/);
  await page.goto("/admin");
  await expect(page).not.toHaveURL(/\/admin/);
});

test("un joueur n’accède pas à la gestion matériel", async ({ page }) => {
  await loginAs(page, "player");
  await page.goto("/club/materiel/gestion");
  await expect(page).not.toHaveURL(/\/club\/materiel\/gestion/);
});

test("un admin ouvre l’administration", async ({ page }) => {
  await loginAs(page, "admin");
  await page.goto("/admin");
  await expect(page).toHaveURL(/\/admin/);
  await expect(
    page.getByRole("heading", { name: "Administration" })
  ).toBeVisible();
});
