/**
 * Recette HTTP de l'artefact standalone, exclusivement avec les émulateurs
 * du projet fictif demo-teamup. Aucune clé Stripe/SMTP ni session réelle.
 */
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { createHmac, randomUUID } from "node:crypto";
import { createServer } from "node:net";
import { initializeApp, deleteApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";

const projectId = "demo-teamup";
const authOnly = process.argv.includes("--auth-only");
for (const name of authOnly ? ["FIREBASE_AUTH_EMULATOR_HOST"] : ["FIREBASE_AUTH_EMULATOR_HOST", "FIRESTORE_EMULATOR_HOST"]) {
  assert.match(process.env[name] ?? "", /^127\.0\.0\.1:\d+$/, `${name} : émulateur local requis`);
}
assert.equal(process.env.GCLOUD_PROJECT, projectId, "Exécuter via emulators:exec --project demo-teamup");
assert.ok(!process.env.GOOGLE_APPLICATION_CREDENTIALS, "Aucun compte de service réel");
assert.ok(!process.env.FIREBASE_WEBAPP_CONFIG, "Interdit sur App Hosting");
const authHost = process.env.FIREBASE_AUTH_EMULATOR_HOST;
const firestoreHost = authOnly ? "127.0.0.1:1" : process.env.FIRESTORE_EMULATOR_HOST;
const webhookSecret = randomUUID();
const runId = randomUUID();
const password = randomUUID();
const app = initializeApp({ projectId });
const auth = getAuth(app);
const db = getFirestore(app);
const users = [];
const flag = db.collection("featureFlags").doc("equipmentShop");
const registration = db.collection("clubRegistrations").doc(`recette-${runId}`);
const probe = createServer();
await new Promise((resolve, reject) => {
  probe.once("error", reject);
  probe.listen(0, "127.0.0.1", resolve);
});
const port = probe.address().port;
await new Promise((resolve) => probe.close(resolve));
const base = `http://127.0.0.1:${port}`;

// Liste blanche d'environnement : aucun secret ni configuration cloud hérité.
const server = spawn(process.execPath, [".next/standalone/server.js"], {
  stdio: ["ignore", "ignore", "inherit"],
  env: {
    NODE_ENV: "production", HOSTNAME: "127.0.0.1", PORT: String(port),
    GCLOUD_PROJECT: projectId, FB_PROJECT_ID: projectId,
    FIREBASE_AUTH_EMULATOR_HOST: authHost, FIRESTORE_EMULATOR_HOST: firestoreHost,
    NEXT_PUBLIC_USE_FIREBASE_EMULATORS: "true",
    NEXT_PUBLIC_FIREBASE_PROJECT_ID: projectId, APP_URL: base,
    STRIPE_WEBHOOK_SECRET: webhookSecret,
  },
});
let checks = 0;
async function http(path, status, { cookie, method = "GET", body, headers = {}, redirectTo } = {}) {
  const response = await fetch(base + path, {
    method, redirect: "manual", signal: AbortSignal.timeout(15000),
    headers: { origin: base, ...(cookie ? { cookie } : {}), ...headers },
    body,
  });
  assert.equal(response.status, status, `${method} ${path}: ${response.status} (attendu ${status})`);
  if (redirectTo) {
    assert.equal(new URL(response.headers.get("location"), base).pathname, redirectTo);
  }
  checks++;
  console.log(`OK ${method} ${path.replace(runId, "fixture")} → ${status}`);
  return response;
}
async function createSession(role, verified = true) {
  const email = `recette-${role}-${randomUUID()}@example.invalid`;
  const user = await auth.createUser({ email, password, emailVerified: verified });
  users.push(user.uid);
  await auth.setCustomUserClaims(user.uid, { role });
  const result = await fetch(`http://${authHost}/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=fake-local-key`, {
    method: "POST", headers: { "content-type": "application/json" },
    body: JSON.stringify({ email, password, returnSecureToken: true }),
    signal: AbortSignal.timeout(10000),
  });
  assert.equal(result.status, 200, "Connexion Auth Emulator");
  const { idToken } = await result.json();
  const response = await http("/api/session", verified ? 200 : 403, {
    method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ idToken }),
  });
  const cookie = response.headers.get("set-cookie")?.split(";")[0];
  if (verified) assert.ok(cookie?.startsWith("__session="));
  console.log(`Session fictive : ${role}, email ${verified ? "vérifié" : "non vérifié"}`);
  return { uid: user.uid, cookie };
}

try {
  let ready = false;
  for (let attempt = 0; attempt < 40 && server.exitCode === null; attempt++) {
    try { ready = (await fetch(base + "/api/health", { signal: AbortSignal.timeout(1000) })).ok; } catch { /* wait */ }
    if (ready) break;
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  assert.ok(ready, "Serveur standalone non démarré");
  // Le projet doit être vide : ne pas écraser un flag existant même dans un émulateur.
  if (!authOnly) assert.equal((await flag.get()).exists, false, "Utiliser un émulateur vierge, sans import");
  for (const path of ["/", "/admin", "/compositions", "/disponibilites", "/equipes",
    "/joueurs", "/joueurs-firestore", "/joueur", "/settings", "/swagger",
    "/club/mes-inscriptions", "/club/materiel/gestion", "/club/materiel/commandes"]) {
    await http(path, 307, { redirectTo: "/login" });
  }
  await http("/login", 200);
  await http("/club/inscription", 200);
  await http("/admin", 307, { cookie: "__session=invalid", redirectTo: "/login" });
  const admin = await createSession("admin");
  const coach = await createSession("coach");
  const player = await createSession("player");
  const other = await createSession("player");
  const treasurer = await createSession("treasurer");
  await createSession("player", false);
  await http("/admin", 200, admin);
  await http("/admin", 307, { ...coach, redirectTo: "/" });
  await http("/compositions", 200, coach);
  await http("/compositions", 307, { ...player, redirectTo: "/joueur" });
  await http("/club/materiel/gestion", 307, { ...player, redirectTo: "/" });

  if (!authOnly) {
    await registration.create({ linkedAccountUids: [player.uid], submitterUid: player.uid, status: "draft" });
    const dossier = `/api/club/registration?id=${registration.id}`;
    await http(dossier, 401);
    await http(dossier, 200, player);
    await http(dossier, 403, other);
    await http(dossier, 200, admin);

    const catalogue = "/api/shop/equipment/products";
    const checkout = "/api/club/equipment/orders/recette-inexistante/checkout";
    for (const mode of ["disabled", "preparation", "open"]) {
      await flag.set({ mode });
      const modeResult = await http("/api/shop/equipment/release-mode", 200);
      assert.equal((await modeResult.json()).mode, mode);
      await http(catalogue, mode === "open" ? 200 : 404);
      await http(catalogue, mode === "disabled" ? 404 : 200, admin);
      await http(catalogue, mode === "disabled" ? 404 : 200, treasurer);
      await http(catalogue, mode === "open" ? 200 : 404, player);
      await http(checkout, 404, { ...player, method: "POST" }); // aucun ordre : jamais de requête Stripe
      await http("/api/club/equipment/orders", mode === "open" ? 200 : 404, player);
      await http("/club/materiel", mode === "open" ? 200 : 404);
    }
  } else {
    console.log("Firestore non exécuté (--auth-only).");
  }

  // Webhook synthétique : refus sans signature, puis événement non payé ignoré.
  const body = JSON.stringify({ type: "checkout.session.completed", data: { object: { payment_status: "unpaid" } } });
  await http("/api/stripe/webhook", 400, { method: "POST", body });
  const timestamp = Math.floor(Date.now() / 1000);
  const mac = createHmac("sha256", webhookSecret).update(`${timestamp}.${body}`).digest("hex");
  const ignored = await http("/api/stripe/webhook", 200, {
    method: "POST", body, headers: { "stripe-signature": `t=${timestamp},v1=${mac}` },
  });
  assert.equal((await ignored.json()).ignored, "checkout completed but payment not settled");
  console.log(`Recette isolée : ${checks} contrôles HTTP réussis.`);
} finally {
  server.kill();
  // Supprimer exclusivement les comptes/dossier créés par ce run ; flag éphémère
  // automatiquement détruit par emulators:exec (émulateur vierge, sans export).
  await Promise.allSettled([...(authOnly ? [] : [registration.delete()]), ...users.map((uid) => auth.deleteUser(uid))]);
  await deleteApp(app);
}
