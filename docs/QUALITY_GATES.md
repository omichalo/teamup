# Quality Gates

Ce document décrit les quality gates du projet et comment les valider.

## Quality Gates locaux

### check:dev (Développement)
```bash
npm run check:dev
```
- Lint (ESLint)
- Plafonds de taille fichiers (`check:file-sizes`, politique universelle sur `src/`)
- Type-check (TypeScript)
- **Utilisation**: Pendant le développement, fréquemment

### check:file-sizes (Structure React / Next)
```bash
npm run check:file-sizes
```
- Parcourt **tout** `src/**/*.ts(x)` (pas de filtre git vs `main`)
- Plafonds par catégorie : pages, composants, `_containers`, `lib/`, tests — voir `scripts/file-size-policy.mjs` et `.cursor/rules/21-react-component-size.mdc`
- Fichiers historiques hors plafond : `scripts/legacy-oversized-files.json` (plafond **figé** par fichier ; interdiction d’augmenter la taille)
- **Échec** si un fichier non listé dépasse son plafond, ou si un fichier listé dépasse son plafond legacy

### check (Complet)
```bash
npm run check
```
- Lint (ESLint)
- Plafonds de taille (`check:file-sizes`)
- Type-check (TypeScript)
- Tests unitaires Jest (`jest --ci`, aligné sur la CI)
- Build (Next.js), avec **ESLint exécuté pendant `next build`** (`eslint.ignoreDuringBuilds: false` dans `next.config.ts`). Une divergence entre lint CLI et build est donc impossible si `npm run check` passe.

### Variables `NEXT_PUBLIC_*` au build

Sans valeurs dans l’environnement au moment du `next build`, le bundle client peut manquer la config Firebase. En local : remplir `.env.local` à partir de `.env.example`. En production : définir les variables dans Firebase App Hosting (`apphosting.yaml`) ou dans les secrets CI, comme pour tout déploiement Next.js.

**Utilisation**: Avant chaque commit/push

### Smoke Tests

#### smoke:web
```bash
npm run smoke:web
```
- Build l'application
- Démarre le serveur
- Teste `/api/health`
- Arrête le serveur
- **Utilisation**: Avant de créer une PR importante

#### emulators:smoke
```bash
npm run emulators:smoke
```
- Build les Firebase Functions
- Démarre les emulators Auth, Firestore, Storage et Functions
- Vérifie que les emulators répondent
- Arrête les emulators
- **Utilisation**: Avant de déployer des Functions

#### emulators:seed:smoke
```bash
npm run emulators:seed:smoke
```
- Démarre les émulateurs, seed les comptes synthétiques et la boutique, vérifie le login Auth `emu-admin`
- Refuse le projet production
- **Utilisation**: Après un changement du seed ou des émulateurs

#### test:rules
```bash
npm run test:rules
```
- Lance les émulateurs Firestore / Storage sur le projet `demo-teamup`
- Vérifie le moindre privilège des rules (lecture profil, escalade, collections Admin SDK, Storage fermé)
- **Utilisation**: Après un changement de `firestore.rules` ou `storage.rules`

#### test:e2e
```bash
npm run test:e2e
```
- Démarre émulateurs + seed synthétique + Next sur le port 3010
- Playwright : login, rôles, panier, navigation desktop et mobile, traces en cas d’échec
- Refuse le projet production ; n’utilise pas Gmail
- **Utilisation**: Avant une PR qui touche l’auth, les rôles ou la boutique

## Règles Cursor et skills projet

- **Règles modulaires** : `.cursor/rules/*.mdc` contiennent le détail des standards (frontmatter `alwaysApply: true` sauf `99-legacy`). C’est la **source de vérité**.
- **`.cursorrules` (racine)** : court pointeur vers `.cursor/rules/` — ne pas y réintroduire de longues copies ; modifier les `.mdc` concernés.
- **Extension club / nouvelles features** : `.cursor/rules/80-club-platform-extension.mdc` regroupe les principes pour bounded contexts, Firestore, paiements, extraction UI (**sans** imposer le refactor des écrans existants).
- **Taille fichiers React/Next** : `.cursor/rules/21-react-component-size.mdc` + `npm run check:file-sizes` (universel sur `src/`, manifeste `scripts/legacy-oversized-files.json`).
- **Skill projet** : `.cursor/skills/teamup-feature-slice/SKILL.md` — checklist pour une livraison verticale (API, rôles, Firestore, qualité). À invoquer ou à associer aux agents Cursor lors du développement des parcours adhésion, présences, tarifs, etc.

## Quality Gates CI

La CI GitHub Actions exécute automatiquement:

1. **Lint**: Vérifie le code avec ESLint (`eslint` en ligne de commande)
2. **File sizes**: `npm run check:file-sizes` (plafonds universels `src/`, manifeste legacy)
3. **Page titles**: `npm run check:page-titles`
4. **Staging env**: sur `staging`, la CI n’injecte que les vars `*_DEV` / `*_STAGING` (aucun repli prod) ; `scripts/assert-ci-staging-env.mjs` refuse une config Firebase / URL hors projet `sqyping-teamup-dev`
5. **Type-check**: Vérifie les types TypeScript
6. **Tests**: `npm test -- --ci` (Jest, sans collecte de coverage — rapidité ; seuils coverage pour `npm run test:coverage` en local ou job dédié si besoin)
7. **Build**: Compile l'application Next.js (**inclut ESLint** comme ci-dessus, doublon acceptable pour une détection précoce dans les logs de job)
8. **TODO Check**: Vérifie qu'il n'y a pas de TODO dans le code
9. **Security Audit**: Audit npm des dépendances de production (`npm audit --omit=dev --audit-level=moderate`) — **bloquant** sur échec (job CI `Security Audit` et workflow security-scan). Un rapport full (incl. devDependencies) est exporté en artifact pour les advisories sans patch upstream.
10. **Playwright, rules and emulators**: `npm run test:rules` puis `npm run test:e2e` sur Java 21 et `firebase-tools@15.38.1`, émulateurs, seed synthétique, mail sink. Artefacts Playwright en cas d’échec.

Le déploiement App Hosting (staging / prod) est déclenché par Firebase au merge sur `staging` ou `main` (option C). La CI GitHub ne déploie pas l’application.

Voir [.github/workflows/ci.yml](../.github/workflows/ci.yml) et [docs/APP_HOSTING_STAGING_SETUP.md](./APP_HOSTING_STAGING_SETUP.md).

## Checklist avant PR

- [ ] `npm run check:dev` passe
- [ ] `npm run check:file-sizes` passe (aucun fichier hors plafond hors manifeste legacy ; pas de croissance des entrées legacy)
- [ ] `npm run check` passe
- [ ] Pas de TODO dans le code
- [ ] Tests existants passent
- [ ] Nouveaux tests ajoutés si nécessaire
- [ ] Documentation mise à jour si nécessaire

## Checklist avant merge

- [ ] Tous les checks CI passent
- [ ] Review approuvée
- [ ] Pas de conflits avec main
- [ ] Smoke tests passent (si applicable)

## Validation manuelle

### Tests unitaires
```bash
npm test
```

### Tests avec coverage
```bash
npm run test:coverage
```

### Tests en mode watch
```bash
npm run test:watch
```

## Intégration continue

Les quality gates sont automatiquement exécutés:
- Sur chaque Pull Request
- Sur chaque push sur `main`

Voir [.github/workflows/ci.yml](../.github/workflows/ci.yml) pour la configuration complète.

