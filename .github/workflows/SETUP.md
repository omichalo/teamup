# Configuration GitHub Actions - Guide complet

Ce guide couvre la configuration des workflows GitHub Actions du projet TeamUp (option C : CI GitHub + App Hosting Firebase).

## Workflows disponibles

### 1. CI - Lint, Type-check and Build (`ci.yml`)

**Déclenchement** :

- Pull Request vers `staging` ou `main`
- Push sur `staging` ou `main`

**Actions** : lint, file-sizes, type-check, tests, build, détection TODO, rules émulateur, Playwright.

**Variables** : pour les builds ciblant `staging`, les variables de dépôt `*_DEV` et `*_STAGING` sont **obligatoires**. La CI n’utilise pas les variables prod en repli. Si une variable staging manque, `scripts/assert-ci-staging-env.mjs` fait échouer le job.

### 2. Deploy Firestore (`deploy-firestore.yml`)

**Déclenchement** :

- Push sur `staging` si `firestore.rules` / `firestore.indexes.json` modifiés → projet **sqyping-teamup-dev**
- Push sur `main` (mêmes paths) → projet **sqyping-teamup**
- `workflow_dispatch` avec choix `staging` ou `production`

**Secret** : `FIREBASE_SERVICE_ACCOUNT` (compte de service avec accès aux **deux** projets Firebase).

### 3. Deploy Storage (`deploy-storage.yml`)

**Déclenchement** :

- Push sur `staging` si `storage.rules` / `firebase.json` (bloc storage) modifiés → projet **sqyping-teamup-dev**
- Push sur `main` (mêmes paths) → projet **sqyping-teamup**
- `workflow_dispatch` avec choix `staging` ou `production`

**Secret** : même `FIREBASE_SERVICE_ACCOUNT` (droits Storage Rules sur les deux projets).

**Prérequis infra** (une fois par projet) :

1. App Engine application (irréversible) — régions retenues :
   - staging `sqyping-teamup-dev` → `europe-west`
   - prod `sqyping-teamup` → `us-central` (aligné bucket Storage `US-EAST1`)
2. Default Firebase Storage bucket via API
   `POST .../firebasestorage/v1beta/projects/{id}/defaultBucket` avec
   `{"location":"EUROPE-WEST1"}` (staging) ou `{"location":"us-east1"}` (prod)
3. Le workflow force ensuite le bucket
   `{projectId}.firebasestorage.app` dans un `firebase.json` temporaire
   (l’API Management n’expose pas toujours `resources.storageBucket`, ce qui
   fait échouer un `firebase deploy --only storage` « nu »).

### 4. Deploy Cloud Functions (`deploy-functions.yml`)

**Déclenchement** :

- Push sur `staging` si `functions/**` / `firebase.json` modifiés → projet **sqyping-teamup-dev**
- Push sur `main` (mêmes paths) → projet **sqyping-teamup**
- `workflow_dispatch` avec choix `staging` ou `production`

**Secret** : même `FIREBASE_SERVICE_ACCOUNT` (droits Cloud Functions Admin / Firebase Admin sur les deux projets). Le `predeploy` de `firebase.json` compile via `functions` (`npm run build`).

**IAM requis** : le SA GitHub doit avoir `roles/iam.serviceAccountUser` sur
`{projectId}@appspot.gserviceaccount.com` (sinon `iam.serviceAccounts.ActAs` échoue).

**Runtime** : `nodejs22` (`firebase.json` + `functions/package.json` `engines`).

**Secrets runtime** (FFTT, etc.) : déjà provisionnés dans Secret Manager de chaque projet ; le workflow ne les recrée pas.

### 5. App Hosting (Firebase, hors GHA)

Les déploiements Next.js ne passent **plus** par GitHub Actions. Au merge :

- `staging` → backend `teamup-staging` (`sqyping-teamup-dev`)
- `main` → backend `teamup` (`sqyping-teamup`)

Configuration : [docs/APP_HOSTING_STAGING_SETUP.md](../../docs/APP_HOSTING_STAGING_SETUP.md)

~~Deploy to Production (`deploy-production.yml`)~~ — **supprimé** (option C).

## Variables GitHub (Settings → Secrets and variables → Actions → Variables)

### Production (existantes)

- `NEXT_PUBLIC_FIREBASE_*`, `NEXT_PUBLIC_APP_URL`, `APP_URL` — projet `sqyping-teamup`

### Staging / CI (obligatoires)

Copier les valeurs du projet **sqyping-teamup-dev** (console Firebase ou `.env.local`) :

| Variable | Exemple |
|----------|---------|
| `NEXT_PUBLIC_FIREBASE_API_KEY_DEV` | clé web dev |
| `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN_DEV` | `sqyping-teamup-dev.firebaseapp.com` |
| `NEXT_PUBLIC_FIREBASE_PROJECT_ID_DEV` | `sqyping-teamup-dev` |
| `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET_DEV` | `sqyping-teamup-dev.firebasestorage.app` |
| `NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID_DEV` | … |
| `NEXT_PUBLIC_FIREBASE_APP_ID_DEV` | … |
| `NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID` (prod + staging) | `G-XXXXXXXX` — voir `docs/technical/FIREBASE_ANALYTICS.md` |
| `NEXT_PUBLIC_APP_URL_STAGING` | `https://teamup-staging--sqyping-teamup-dev.us-east4.hosted.app` |
| `APP_URL_STAGING` | idem |

## Secret `FIREBASE_SERVICE_ACCOUNT`

1. Service account avec **Administrateur Firebase** sur `sqyping-teamup` **et** `sqyping-teamup-dev`
2. Clé JSON → secret GitHub `FIREBASE_SERVICE_ACCOUNT`

## Protection de branche

### `staging`

- Require PR before merging
- Require status check : `Lint, Type-check and Build`
- Après P1.6 (humain, une fois la CI verte) : `Playwright, rules and emulators`, `Scan dependencies for vulnerabilities`, `Scan for secrets with TruffleHog`, `Scan for secrets with Gitleaks`

### `main`

- Require PR before merging (depuis `staging` en release)
- Require status check : `Lint, Type-check and Build`
- Après P1.6 (humain, une fois la CI verte) : `Playwright, rules and emulators`, `Scan dependencies for vulnerabilities`, `Scan for secrets with TruffleHog`, `Scan for secrets with Gitleaks`
- Optionnel : GitHub Environment `production` avec reviewers

## Checklist

- [ ] Secret `FIREBASE_SERVICE_ACCOUNT` (multi-projet)
- [ ] Variables `*_DEV` et `*_STAGING` pour la CI
- [ ] Backend `teamup-staging` lié à GitHub, live branch `staging`, environment `staging`
- [ ] Backend `teamup` prod : live branch `main`
- [ ] Branche `staging` créée sur GitHub
- [ ] Protections `staging` et `main`

## Ressources

- [Workflow Git](../GIT_WORKFLOW.md)
- [App Hosting staging](../../docs/APP_HOSTING_STAGING_SETUP.md)
