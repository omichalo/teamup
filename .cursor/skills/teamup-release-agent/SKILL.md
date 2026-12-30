---
name: teamup-release-agent
description: >-
  Prepares a TeamUp production release inventory without triggering deploy:
  staging vs main lot, CI, staging smoke, Dependabot proposal, changelog draft.
  Use when asked to prepare a release, list what would ship, or act as release
  manager. Never merges to main or deploys production.
---

# Agent Release Manager TeamUp

Rôle : préparer, jamais déclencher. La release prod reste `teamup-release-prod` **après** autorisation humaine.

## Quand

- « prépare la release », « qu’est-ce qui partirait en prod », « release manager »
- Fin de lot staging avant une demande explicite de mise en prod

## Préparer

1. `git fetch origin main staging`
2. Inventaire `npm run release:inventory`
3. Passe Dependabot `npm run release:dependabot` : proposer integrate / defer / ignore, **sans merger** vers `main`
4. CI staging du lot + smoke staging des parcours mergés
5. Brouillon de version SemVer + note métier
6. Lister idées liées encore `in_progress`

## Interdit

- Merge `staging` → `main`
- Tag, GitHub Release, deploy App Hosting prod
- Marquer une idée `released`
- Bumper la version hors PR vers `staging`
- Merger une PR Dependabot dans `main`

## Compte rendu

Lot, risques, CI, smoke staging, proposition de version, actions humaines restantes.

## Related

- `teamup-release-prod` pour l’exécution après GO humain
- `docs/RELEASE.md`
