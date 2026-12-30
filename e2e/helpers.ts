import { expect, type Page } from "@playwright/test";
import {
  EMULATOR_SEED_ACCOUNTS,
  EMULATOR_SEED_PASSWORD_FIXTURE,
} from "../src/lib/firebase-emulator-seed";

export const EMULATOR_PASSWORD =
  process.env.TEAMUP_EMULATOR_SEED_PASSWORD?.trim() ||
  EMULATOR_SEED_PASSWORD_FIXTURE;

export function emulatorAccount(
  role: "admin" | "coach" | "player" | "secretary" | "treasurer"
) {
  const account = EMULATOR_SEED_ACCOUNTS.find((entry) => entry.role === role);
  if (!account) {
    throw new Error(`Compte émulateur introuvable pour le rôle ${role}`);
  }
  return account;
}

export async function loginAs(
  page: Page,
  role: "admin" | "coach" | "player" | "secretary" | "treasurer"
): Promise<void> {
  const account = emulatorAccount(role);
  await page.goto("/login");
  await page.getByLabel("Email").fill(account.email);
  await page.getByRole("textbox", { name: "Mot de passe" }).fill(EMULATOR_PASSWORD);
  await page.getByRole("button", { name: "Se connecter" }).click();
  await expect(page).not.toHaveURL(/\/login/);
}
