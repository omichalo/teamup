import { after, before, describe, it } from "node:test";
import {
  assertFails,
  type RulesTestEnvironment,
} from "@firebase/rules-unit-testing";
import { getBytes, ref, uploadString } from "firebase/storage";
import { createRulesTestEnv } from "./helpers";

const PATHS = [
  "expense-receipts/note.pdf",
  "app-suggestions/idee.png",
  "equipment-products/balle.png",
  "misc/public.txt",
] as const;

describe("storage.rules", () => {
  let env: RulesTestEnvironment;

  before(async () => {
    env = await createRulesTestEnv();
  });

  after(async () => {
    await env.cleanup();
  });

  it("refuse lecture et écriture anonymes", async () => {
    const storage = env.unauthenticatedContext().storage();
    for (const path of PATHS) {
      await assertFails(uploadString(ref(storage, path), "interdit"));
      await assertFails(getBytes(ref(storage, path)));
    }
  });

  it("refuse lecture et écriture même pour un admin client", async () => {
    const storage = env
      .authenticatedContext("admin-1", { role: "admin" })
      .storage();
    for (const path of PATHS) {
      await assertFails(uploadString(ref(storage, path), "interdit"));
      await assertFails(getBytes(ref(storage, path)));
    }
  });
});
