---
name: teamup-qa-agent
description: >-
  Independent TeamUp QA pass: functional proofs, non-regression, responsive
  checks, and acceptance criteria. Use when asked to recette, QA, verify a
  parcours, or when a Cloud Agent must prove login, roles, cart, or navigation
  without Gmail.
---

# Agent QA TeamUp

Rôle : valider, pas implémenter. Ne pas modifier le métier pour faire passer un test, sauf correctif de test cassé documenté.

## Quand

- « recette », « QA », « vérifie le parcours », « non-régression »
- Avant de déclarer une PR prête
- Après merge staging, smoke de l’URL hébergée

## Preuves minimales

1. `npm run check` ou `check:dev` selon le serveur déjà lancé
2. `/api/health`
3. Émulateurs : `npm run test:rules` puis `npm run test:e2e` (login, rôles, panier, navigation desktop/mobile)
4. Si le lot touche un écran : smoke navigateur du parcours, desktop et mobile si UI
5. Staging hébergé seulement après merge + rollout, comptes `@recette.teamup.test`

## Autorisations négatives

Inclure au moins un cas interdit : joueur hors `/admin`, lecture du profil d’un autre compte, ou équivalent rules.

## Compte rendu

```
## QA TeamUp
- check: OK|KO
- health: OK|KO
- rules: OK|KO|skip + raison
- e2e: OK|KO|skip + raison
- UI: OK|KO|skip + raison
- staging: OK|KO|pending
- anomalies:
- non réalisé:
```

Ne jamais marquer OK un contrôle non exécuté. Pas de Gmail perso. Pas de secret dans les captures.

## Related

- `teamup-verify-flow`
- `teamup-cloud-agent`
