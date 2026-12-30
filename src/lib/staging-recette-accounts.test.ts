import { USER_ROLES } from "@/lib/auth/roles";
import {
  STAGING_RECETTE_ACCOUNTS,
  STAGING_RECETTE_PASSWORD_ENV_NAMES,
  assertStagingRecetteAllowed,
  isStagingRecetteEmail,
  provisionStagingRecetteAccounts,
  resolveStagingRecettePasswords,
  type StagingRecetteAuth,
  type StagingRecetteDb,
} from "@/lib/staging-recette-accounts";

const SAMPLE_PASSWORD = "Recette-TeamUp-1!";

type MemoryUser = {
  uid: string;
  email: string;
  password: string;
  displayName: string;
  emailVerified: boolean;
  claims: Record<string, unknown>;
};

function createMemoryAuth(): StagingRecetteAuth & { users: Map<string, MemoryUser> } {
  const users = new Map<string, MemoryUser>();
  const findByEmail = (email: string): MemoryUser | undefined =>
    [...users.values()].find((user) => user.email === email);

  return {
    users,
    async getUser(uid) {
      const user = users.get(uid);
      if (!user) {
        throw Object.assign(new Error("missing"), { code: "auth/user-not-found" });
      }
      return { uid: user.uid };
    },
    async getUserByEmail(email) {
      const user = findByEmail(email);
      if (!user) {
        throw Object.assign(new Error("missing"), { code: "auth/user-not-found" });
      }
      return { uid: user.uid };
    },
    async createUser(properties) {
      if (users.has(properties.uid) || findByEmail(properties.email)) {
        throw Object.assign(new Error("exists"), {
          code: "auth/email-already-exists",
        });
      }
      users.set(properties.uid, {
        uid: properties.uid,
        email: properties.email,
        password: properties.password,
        displayName: properties.displayName,
        emailVerified: properties.emailVerified,
        claims: {},
      });
      return { uid: properties.uid };
    },
    async updateUser(uid, properties) {
      const current = users.get(uid);
      if (!current) {
        throw Object.assign(new Error("missing"), { code: "auth/user-not-found" });
      }
      users.set(uid, { ...current, ...properties });
      return { uid };
    },
    async setCustomUserClaims(uid, claims) {
      const current = users.get(uid);
      if (!current) {
        throw Object.assign(new Error("missing"), { code: "auth/user-not-found" });
      }
      current.claims = claims;
    },
  };
}

function createMemoryDb(): StagingRecetteDb & {
  docs: Map<string, Record<string, unknown>>;
} {
  const docs = new Map<string, Record<string, unknown>>();
  return {
    docs,
    collection(name: string) {
      return {
        doc(id: string) {
          return {
            async set(data: Record<string, unknown>) {
              docs.set(`${name}/${id}`, data);
            },
          };
        },
      };
    },
  };
}

describe("staging-recette-accounts", () => {
  it("n'utilise que des emails de recette et les rôles club", () => {
    expect(STAGING_RECETTE_ACCOUNTS.map((account) => account.role)).toEqual([
      USER_ROLES.ADMIN,
      USER_ROLES.SECRETARY,
      USER_ROLES.TREASURER,
      USER_ROLES.COACH,
      USER_ROLES.PLAYER,
    ]);
    for (const account of STAGING_RECETTE_ACCOUNTS) {
      expect(isStagingRecetteEmail(account.email)).toBe(true);
      expect(account.email).not.toMatch(/gmail\.com$/);
    }
    expect(STAGING_RECETTE_PASSWORD_ENV_NAMES).toHaveLength(5);
  });

  it("refuse la prod, App Hosting, les émulateurs et un autre projet", () => {
    expect(() =>
      assertStagingRecetteAllowed("sqyping-teamup", {})
    ).toThrow(/production/);
    expect(() =>
      assertStagingRecetteAllowed("sqyping-teamup-dev", {
        FIREBASE_WEBAPP_CONFIG: '{"projectId":"sqyping-teamup-dev"}',
      })
    ).toThrow(/App Hosting/);
    expect(() =>
      assertStagingRecetteAllowed("sqyping-teamup-dev", {
        FIRESTORE_EMULATOR_HOST: "127.0.0.1:8080",
      })
    ).toThrow(/émulateurs/);
    expect(() => assertStagingRecetteAllowed("demo-teamup", {})).toThrow(
      /sqyping-teamup-dev/
    );
  });

  it("autorise uniquement le projet staging live", () => {
    expect(() =>
      assertStagingRecetteAllowed("sqyping-teamup-dev", {})
    ).not.toThrow();
  });

  it("exige les cinq secrets sans les journaliser", () => {
    expect(() => resolveStagingRecettePasswords({})).toThrow(
      /TEAMUP_RECETTE_ADMIN_PASSWORD/
    );
    const env = Object.fromEntries(
      STAGING_RECETTE_ACCOUNTS.map((account) => [
        account.passwordEnv,
        SAMPLE_PASSWORD,
      ])
    );
    expect(resolveStagingRecettePasswords(env)["recette-admin"]).toBe(
      SAMPLE_PASSWORD
    );
  });

  it("provisionne Auth, claims et profils de façon idempotente", async () => {
    const auth = createMemoryAuth();
    const db = createMemoryDb();
    const passwords = Object.fromEntries(
      STAGING_RECETTE_ACCOUNTS.map((account) => [account.uid, SAMPLE_PASSWORD])
    );

    const first = await provisionStagingRecetteAccounts({
      auth,
      db,
      passwords,
      nowIso: "2026-12-30T00:00:00.000Z",
    });
    const second = await provisionStagingRecetteAccounts({
      auth,
      db,
      passwords,
      nowIso: "2026-12-30T00:00:00.000Z",
    });

    expect(first.uids).toEqual(
      STAGING_RECETTE_ACCOUNTS.map((account) => account.uid)
    );
    expect(second.uids).toEqual(first.uids);
    expect(auth.users.get("recette-coach")?.claims).toEqual({
      role: USER_ROLES.COACH,
      coachRequestStatus: "approved",
    });
    expect(db.docs.get("users/recette-player")).toMatchObject({
      email: "player@recette.teamup.test",
      role: USER_ROLES.PLAYER,
      recetteAccount: true,
    });
  });
});
