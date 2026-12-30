import { USER_ROLES } from "@/lib/auth/roles";
import {
  EMULATOR_SEED_ACCOUNTS,
  EMULATOR_SEED_PASSWORD_FIXTURE,
  assertEmulatorSeedAllowed,
  isSyntheticEmulatorEmail,
  resolveEmulatorSeedPassword,
  resolveEmulatorSeedProjectId,
  seedFirebaseEmulators,
  type EmulatorSeedAuth,
  type EmulatorSeedDb,
} from "@/lib/firebase-emulator-seed";

type MemoryUser = {
  uid: string;
  email: string;
  password: string;
  displayName: string;
  emailVerified: boolean;
  claims: Record<string, unknown>;
};

function createMemoryAuth(initial: MemoryUser[] = []): EmulatorSeedAuth & {
  users: Map<string, MemoryUser>;
} {
  const users = new Map(initial.map((user) => [user.uid, { ...user }]));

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

function createMemoryDb(): EmulatorSeedDb & {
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

describe("firebase-emulator-seed", () => {
  it("n'utilise que des emails synthétiques et les rôles club", () => {
    expect(EMULATOR_SEED_ACCOUNTS.map((account) => account.role)).toEqual([
      USER_ROLES.ADMIN,
      USER_ROLES.SECRETARY,
      USER_ROLES.TREASURER,
      USER_ROLES.COACH,
      USER_ROLES.PLAYER,
    ]);
    for (const account of EMULATOR_SEED_ACCOUNTS) {
      expect(isSyntheticEmulatorEmail(account.email)).toBe(true);
      expect(account.email).not.toMatch(/gmail\.com$/);
    }
  });

  it("refuse le seed hors émulateur, en prod et sur App Hosting", () => {
    expect(() =>
      assertEmulatorSeedAllowed("sqyping-teamup-dev", {})
    ).toThrow(/FIREBASE_AUTH_EMULATOR_HOST/);
    expect(() =>
      assertEmulatorSeedAllowed("sqyping-teamup", {
        FIREBASE_AUTH_EMULATOR_HOST: "127.0.0.1:9099",
        FIRESTORE_EMULATOR_HOST: "127.0.0.1:8080",
      })
    ).toThrow(/production/);
    expect(() =>
      assertEmulatorSeedAllowed("sqyping-teamup-dev", {
        FIREBASE_AUTH_EMULATOR_HOST: "127.0.0.1:9099",
        FIRESTORE_EMULATOR_HOST: "127.0.0.1:8080",
        FIREBASE_WEBAPP_CONFIG: '{"projectId":"sqyping-teamup-dev"}',
      })
    ).toThrow(/App Hosting/);
  });

  it("autorise le seed uniquement avec les hôtes émulateur du projet dev", () => {
    expect(() =>
      assertEmulatorSeedAllowed("sqyping-teamup-dev", {
        FIREBASE_AUTH_EMULATOR_HOST: "127.0.0.1:9099",
        FIRESTORE_EMULATOR_HOST: "127.0.0.1:8080",
      })
    ).not.toThrow();
  });

  it("résout le projet et le mot de passe fixture sans donnée réelle", () => {
    expect(resolveEmulatorSeedProjectId({})).toBe("sqyping-teamup-dev");
    expect(resolveEmulatorSeedPassword({})).toBe(EMULATOR_SEED_PASSWORD_FIXTURE);
    expect(
      resolveEmulatorSeedPassword({
        TEAMUP_EMULATOR_SEED_PASSWORD: " Override-TeamUp-2! ",
      })
    ).toBe("Override-TeamUp-2!");
  });

  it("crée les comptes Auth, claims et profils Firestore de façon idempotente", async () => {
    const auth = createMemoryAuth();
    const db = createMemoryDb();

    const first = await seedFirebaseEmulators({
      auth,
      db,
      password: EMULATOR_SEED_PASSWORD_FIXTURE,
      nowIso: "2026-12-30T00:00:00.000Z",
    });
    const second = await seedFirebaseEmulators({
      auth,
      db,
      password: EMULATOR_SEED_PASSWORD_FIXTURE,
      nowIso: "2026-12-30T00:00:00.000Z",
    });

    expect(first.uids).toEqual(EMULATOR_SEED_ACCOUNTS.map((account) => account.uid));
    expect(second.uids).toEqual(first.uids);
    expect(auth.users.size).toBe(EMULATOR_SEED_ACCOUNTS.length);

    const admin = auth.users.get("emu-admin");
    expect(admin?.emailVerified).toBe(true);
    expect(admin?.claims).toEqual({
      role: USER_ROLES.ADMIN,
      coachRequestStatus: "none",
    });
    expect(db.docs.get("users/emu-coach")).toMatchObject({
      email: "coach@emulator.teamup.test",
      role: USER_ROLES.COACH,
      coachRequestStatus: "approved",
      seededBy: "emulator-seed",
    });
  });
});
