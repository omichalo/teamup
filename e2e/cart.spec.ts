import { expect, test } from "./test";
import { EMULATOR_SEED_SHOP_PRODUCT_NAME } from "../src/lib/firebase-emulator-seed-shop";

test("un visiteur ajoute un article synthétique au panier", async ({ page }) => {
  await page.goto("/club/materiel");
  await expect(page.getByText(EMULATOR_SEED_SHOP_PRODUCT_NAME)).toBeVisible();
  await page
    .getByRole("button", {
      name: `Ajouter ${EMULATOR_SEED_SHOP_PRODUCT_NAME} au panier`,
    })
    .click();
  await page.goto("/club/materiel/panier");
  await expect(page.getByText(EMULATOR_SEED_SHOP_PRODUCT_NAME)).toBeVisible();
  await expect(page.getByText("Votre panier est vide")).toHaveCount(0);
});
