import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import {
  initializeTestEnvironment,
  type RulesTestEnvironment,
} from "@firebase/rules-unit-testing";

export const RULES_TEST_PROJECT_ID = "demo-teamup";

export async function createRulesTestEnv(): Promise<RulesTestEnvironment> {
  return initializeTestEnvironment({
    projectId: RULES_TEST_PROJECT_ID,
    firestore: {
      rules: readFileSync(resolve(process.cwd(), "firestore.rules"), "utf8"),
    },
    storage: {
      rules: readFileSync(resolve(process.cwd(), "storage.rules"), "utf8"),
    },
  });
}

export async function seedUserProfile(
  env: RulesTestEnvironment,
  uid: string,
  role: string
): Promise<void> {
  await env.withSecurityRulesDisabled(async (context) => {
    await context.firestore().collection("users").doc(uid).set({
      email: `${uid}@emulator.teamup.test`,
      displayName: uid,
      role,
      coachRequestStatus: "none",
      appMaintainer: false,
    });
  });
}
