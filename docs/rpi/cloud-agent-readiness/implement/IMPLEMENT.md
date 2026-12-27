# Implement — cloud-agent-readiness

## Progress

| Phase | Status | Notes / PR |
|-------|--------|------------|
| Research / audit | done | Docs RPI |
| Plan | done | Arbitrages P0 tranchés |
| P0.1 CI staging fail-closed | PR ouverte | https://github.com/omichalo/teamup/pull/635 |
| P0.2 environment.json | PR ouverte | https://github.com/omichalo/teamup/pull/636 |
| P0.5 gardes Firebase / Stripe | PR ouverte | https://github.com/omichalo/teamup/pull/637 |
| P0.6 skill / docs | cette PR | skill `teamup-cloud-agent`, AGENTS, verify-flow, guides |
| P0.3 / P0.4 / P0.8 console + premier run cloud | pending humain | Voir CONSOLE_ACTIONS |
| P1 | not started | |
| P2 | not started | |

## Console déjà faite

- Variables GitHub `*_DEV` / `*_STAGING` présentes (noms uniquement vérifiés).
- Protection `staging` : PR obligatoire, 0 approbation GitHub (seul mainteneur), check `Lint, Type-check and Build`.

## Deviations from plan

- Builds Grok clonent la default branch GitHub (`main`). Tant que `.cursor/environment.json` n’est pas sur `main`, le dashboard doit reprendre les mêmes scripts, ou une release ultérieure portera la config.
- Smoke P0 cloud limité à health + pages publiques.

## Follow-ups

- Review + merge humain des PRs P0 vers `staging` (pas de merge auto).
- Configurer l’environnement Grok, secrets staging, premier run cloud réel.
- P1 : émulateurs, seed, Playwright, MCP Firebase staging-only.
