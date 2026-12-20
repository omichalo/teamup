---
name: teamup-release-prod
description: >-
  Prepares and finalizes a TeamUp production release: inventory of staging vs
  main, SemVer bump, changelog, release notes, PR staging to main, tag, GitHub
  Release, and idea-box closure. Use when the user asks for a release, mise en
  prod, version, release note, changelog, or to ship staging to production.
---

# Release production TeamUp

Une release = **tout le lot** déjà mergé sur `staging` et absent de `main`, avec **une version** et **une note métier**.

Playbook humain : [`docs/RELEASE.md`](../../../docs/RELEASE.md).  
Ne jamais pousser ni merger sur `main` hors PR. Ne pas merger la PR release sans demande explicite.

## Quand l'utiliser

- « fais une release », « mets en prod », « release note », « versionne »
- Après validation staging d'une ou plusieurs évolutions (smoke staging du lot inclus)

`teamup-ship-staging` s'arrête à la PR vers `staging`. Ce skill prend le relais.

## Phase A — Préparer

1. `git fetch origin main staging`
2. Inventaire : `npm run release:inventory` (ou `--json`)
3. Si `commitCount = 0` : stop, rien à releaser
4. Lister le lot : PR staging, commits, idées liées (`Idée:` dans les corps de PR)
5. Proposer la version :
   - défaut = `suggestedVersion` de l'inventaire
   - **mineur** s'il y a un `feat` ; **correctif** si uniquement des `fix` / chores
   - **majeur** seulement si l'utilisateur le demande
6. Rédiger `CHANGELOG.md` : déplacer le lot sous `## [X.Y.Z] - YYYY-MM-DD`, laisser `## [Unreleased]` vide
7. Note métier (français club, pas de jargon agent) :

```markdown
## TeamUp X.Y.Z

### Nouveautés
- …

### Corrections
- …

### À savoir
- impacts secrétariat / trésorerie / coachs, rules Firestore, etc.
```

8. Si version ou changelog pas encore sur `staging` :
   - branche `chore/release-X.Y.Z` depuis `staging`
   - `npm version X.Y.Z --no-git-tag-version`
   - mettre à jour `CHANGELOG.md`
   - `npm run check` puis PR vers **staging**
9. Smoke staging du **lot** (`teamup-verify-flow`, section staging) : chaque parcours métier encore non rejoué depuis son merge
10. Présenter version + note + inventaire + résultat smoke staging ; attendre validation avant la PR prod

## Phase B — Ouvrir la release prod

Après merge de la préparation sur `staging` (CI verte) **et** smoke staging du lot :

```bash
gh pr create --base main --head staging --title "release: X.Y.Z — résumé court" --body "…"
```

Corps : note de release, idées du lot, plan de test (CI, smoke staging, health prod, rules si besoin).

Rendre l'URL. Rappeler : merger seulement après CI / accord.

## Phase C — Finaliser (après merge `main` + rollout prod)

Ne rien marquer `released` avant confirmation prod.

1. Attendre App Hosting prod (`main` / backend `teamup`, projet `sqyping-teamup`)
2. `curl -sS https://teamup.sqyping.fr/api/health` → `ok: true` et `version: X.Y.Z`
3. Smoke prod : health obligatoire ; parcours authentifiés du lot déjà validés sur **staging**. Smoke prod connecté seulement si une session prod est déjà dispo — ne pas reset les comptes club en prod
4. Tag + GitHub Release (notes = changelog de cette version) :
   ```bash
   git fetch origin main
   git tag -a vX.Y.Z origin/main -m "TeamUp X.Y.Z"
   git push origin vX.Y.Z
   gh release create vX.Y.Z --title "TeamUp X.Y.Z" --notes-file …
   ```
5. `teamup-idea-box-sync` : **chaque** idée du lot → `released` + `maintainerNote` métier
6. Si `origin/staging` a divergé : PR de sync `main` → `staging` (ne pas pousser staging en direct)

## Hotfix

Même rituel, version **correctif**. Si staging contient un lot non validé, ne pas le mettre en prod avec le hotfix.

## Interdits

- Push direct `staging` / `main`
- Release sans version, sans changelog, ou sans note
- Bumper la version sans PR vers `staging`
- Taguer avant le merge `main` et le health prod
- Idées `released` trop tôt
