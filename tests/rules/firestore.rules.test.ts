import assert from "node:assert/strict";
import { after, before, beforeEach, describe, it } from "node:test";
import {
  assertFails,
  assertSucceeds,
  type RulesTestEnvironment,
} from "@firebase/rules-unit-testing";
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
} from "firebase/firestore";
import { createRulesTestEnv, seedUserProfile } from "./helpers";

describe("firestore.rules", () => {
  let env: RulesTestEnvironment;

  before(async () => {
    env = await createRulesTestEnv();
  });

  beforeEach(async () => {
    await env.clearFirestore();
    await seedUserProfile(env, "player-1", "player");
    await seedUserProfile(env, "player-2", "player");
    await seedUserProfile(env, "coach-1", "coach");
    await seedUserProfile(env, "admin-1", "admin");
    await env.withSecurityRulesDisabled(async (context) => {
      const db = context.firestore();
      await db.collection("players").doc("p1").set({ lastName: "Synth" });
      await db.collection("teams").doc("t1").set({ name: "Équipe test" });
      await db.collection("clubRegistrations").doc("r1").set({ status: "paid" });
      await db.collection("appSuggestions").doc("s1").set({ title: "Idée" });
      await db.collection("equipmentProducts").doc("prod-1").set({ name: "Balle" });
    });
  });

  after(async () => {
    await env.cleanup();
  });

  it("refuse toute lecture anonyme", async () => {
    const db = env.unauthenticatedContext().firestore();
    await assertFails(getDoc(doc(db, "users/player-1")));
    await assertFails(getDoc(doc(db, "teams/t1")));
  });

  it("laisse un joueur lire son profil et refuse celui d’un autre", async () => {
    const db = env.authenticatedContext("player-1", { role: "player" }).firestore();
    await assertSucceeds(getDoc(doc(db, "users/player-1")));
    await assertFails(getDoc(doc(db, "users/player-2")));
  });

  it("empêche l’escalade de rôle d’un joueur", async () => {
    const db = env.authenticatedContext("player-1", { role: "player" }).firestore();
    await assertFails(
      updateDoc(doc(db, "users/player-1"), { role: "admin" })
    );
    await assertSucceeds(
      updateDoc(doc(db, "users/player-1"), { displayName: "Joueur test" })
    );
  });

  it("réserve la liste des joueurs au coach et à l’admin", async () => {
    const playerDb = env
      .authenticatedContext("player-1", { role: "player" })
      .firestore();
    const coachDb = env
      .authenticatedContext("coach-1", { role: "coach" })
      .firestore();
    await assertFails(getDocs(collection(playerDb, "players")));
    await assertSucceeds(getDocs(collection(coachDb, "players")));
  });

  it("autorise la lecture d’équipe authentifiée et l’écriture coach", async () => {
    const playerDb = env
      .authenticatedContext("player-1", { role: "player" })
      .firestore();
    const coachDb = env
      .authenticatedContext("coach-1", { role: "coach" })
      .firestore();
    await assertSucceeds(getDoc(doc(playerDb, "teams/t1")));
    await assertFails(setDoc(doc(playerDb, "teams/t2"), { name: "Interdit" }));
    await assertSucceeds(setDoc(doc(coachDb, "teams/t2"), { name: "Autorisé" }));
  });

  it("laisse l’admin lire et supprimer un profil", async () => {
    const db = env.authenticatedContext("admin-1", { role: "admin" }).firestore();
    const snap = await assertSucceeds(getDoc(doc(db, "users/player-2")));
    assert.equal(snap.data()?.role, "player");
    await assertSucceeds(deleteDoc(doc(db, "users/player-2")));
  });

  it("ferme les collections Admin SDK au SDK client", async () => {
    const db = env.authenticatedContext("admin-1", { role: "admin" }).firestore();
    await assertFails(getDoc(doc(db, "clubRegistrations/r1")));
    await assertFails(getDoc(doc(db, "appSuggestions/s1")));
    await assertFails(getDoc(doc(db, "equipmentProducts/prod-1")));
    await assertFails(setDoc(doc(db, "availabilities/a1"), { present: true }));
    await assertFails(getDoc(doc(db, "unknownCollection/x")));
  });
});
