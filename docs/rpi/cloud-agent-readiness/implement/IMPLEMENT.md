# Implement — cloud-agent-readiness

## Progress

| Phase | Status | Notes / PR |
|-------|--------|------------|
| Research / audit | done | Docs RPI |
| Plan | done | Arbitrages P0 tranchés |
| P0.1 CI staging fail-closed | merged staging | https://github.com/omichalo/teamup/pull/635 |
| P0.2 environment.json | merged staging | https://github.com/omichalo/teamup/pull/636 |
| P0.5 gardes Firebase / Stripe | merged staging | https://github.com/omichalo/teamup/pull/637 |
| P0.6 skill / docs | merged staging | https://github.com/omichalo/teamup/pull/638 |
| P0 follow-up Codex P2 | merged staging | https://github.com/omichalo/teamup/pull/639 |
| P0.3 / P0.4 / P0.8 console + premier run cloud | done | environnement `teamup-staging`, smoke P0 cloud OK |
| P1.1 emulators | merged staging | https://github.com/omichalo/teamup/pull/640 |
| P1.1 follow-up | merged staging | https://github.com/omichalo/teamup/pull/641 |
| P1.2 seed synthétique | merged staging | https://github.com/omichalo/teamup/pull/650 |
| P1.3 comptes de recette | merged staging | https://github.com/omichalo/teamup/pull/651 |
| P1.4 Playwright | in progress | login, rôles, panier, navigation desktop/mobile, traces |
| P1.5 rules emulator | in progress | Firestore / Storage via `@firebase/rules-unit-testing` |
| P1.6–P1.8 | not started | CI Playwright, skills, sink |
| P2 | not started | |

## Console déjà faite

- Variables GitHub `*_DEV` / `*_STAGING` présentes (noms uniquement vérifiés).
- Protection `staging` : PR obligatoire, 0 approbation GitHub (seul mainteneur), check `Lint, Type-check and Build`.
- Environnement Cloud Agent `teamup-staging` : secrets staging, Build actif, Base branch `staging`, stale builds seuil `0`.
- Premier run cloud P0 : `staging` `97ef819`, Node 22, projet `sqyping-teamup-dev`, smoke health + pages publiques.

## Deviations from plan

- Builds Grok clonent la default branch GitHub (`main`). Tant que `.cursor/environment.json` n’est pas sur `main`, le dashboard reprend les mêmes scripts.
- Smoke P0 cloud limité à health + pages publiques.
- P1.1 : les émulateurs restent opt-in (`NEXT_PUBLIC_USE_FIREBASE_EMULATORS`). Le live `sqyping-teamup-dev` reste le défaut Mac / smoke P0.
- P1.2 : le seed n’écrit que dans les émulateurs ; il ne bascule pas `npm run dev` hors live.
- P1.3 : comptes live staging distincts du seed émulateur ; secrets dashboard déjà saisis.
- P1.4 : Playwright tourne contre les émulateurs et le seed synthétique, pas contre staging live.
- P1.5 : les tests de rules utilisent le projet `demo-teamup`, jamais la prod.

## Follow-ups

- P1.4 / P1.5 : ouvrir la PR vers `staging` (merge humain).
- P1.6 ensuite : brancher Playwright en CI.
