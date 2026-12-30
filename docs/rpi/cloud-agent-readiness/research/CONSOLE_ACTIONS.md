# Actions console

Ces étapes ne peuvent pas être faites depuis le dépôt seul.

## Déjà fait pendant P0

- GitHub Variables `NEXT_PUBLIC_FIREBASE_*_DEV`, `NEXT_PUBLIC_APP_URL_STAGING`, `APP_URL_STAGING` créées (valeurs non documentées ici).
- Protection `staging` : PR obligatoire, `required_approving_review_count = 0` (décision solo mainteneur, 2026-12-27).

## Encore à faire (humain)

## Grok Build

1. Vérifier que le plan inclut les Cloud Agents.
2. Dashboard → Integrations → GitHub : app Cursor/Grok Build autorisée sur `omichalo/teamup`.
3. Cloud Agents → Environments : créer un environnement **teamup-staging**, repo unique, `environment.json location` = `.cursor/environment.json` (après commit du fichier).
4. Settings Cloud Agents → **Base branch = `staging`**.
5. Builds → Update stale builds = on, seuil `0` si disponible, sinon le plus bas.
6. Ne pas épingler un snapshot personnel qui ignore le fichier repo.
7. Secrets d’environnement : uniquement staging / emulator, types Runtime Secret pour le sensible.
8. MCP : ne pas réutiliser `~/.cursor/mcp.json` du Mac. Si MCP Firebase cloud : identité staging, HTTP si possible.
9. Network : commencer Allow all ; restreindre en P1 si besoin, en listant `registry.npmjs.org`, GitHub, Firebase, Stripe test.

## GitHub

1. Settings → Variables : `*_DEV` / `*_STAGING` — **fait**.
2. Vérifier Environments : aucun aujourd’hui ; optionnel `production` plus tard.
3. `staging` : PR + CI obligatoires, 0 approbation GitHub — **fait**. `main` inchangé dans ce lot.
4. P1.6 : après CI verte du lot, rendre requis `Scan dependencies for vulnerabilities`, TruffleHog, Gitleaks, et `Playwright, rules and emulators`. Ne pas le faire tant que le scan functions est rouge.
5. Ne pas coller de clé prod dans les variables de PR staging.

## Firebase / Google Cloud

1. Aucune action prod.
2. P1.3 : comptes Auth `@recette.teamup.test` sur `sqyping-teamup-dev` ; coller les `TEAMUP_RECETTE_*_PASSWORD` en Runtime Secrets du dashboard, sans les mettre dans le chat.
3. P1 : confirmer Stripe **test** sur App Hosting staging.
4. Plus tard : SA GitHub distinct staging vs prod ; WIF/OIDC.

## Stripe

1. Confirmer que staging App Hosting utilise une clé `sk_test_`.
2. Ne jamais fournir `sk_live_` à un agent cloud.

## Preuve à rapporter après chaque action console

Capture ou export **sans secret** : nom d’environnement, base branch, liste des **noms** de secrets, dernier Build `bld-...` et SHA `staging`.
