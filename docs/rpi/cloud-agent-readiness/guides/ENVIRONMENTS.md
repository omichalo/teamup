# Environnements — Cloud Agent Readiness

## Local Mac

- Branche libre, souvent `feature/*` depuis `staging`.
- `.env.local` + service account **dev**.
- `npm run dev` / hooks `sessionStart`.
- Firebase : `sqyping-teamup-dev` live (émulateurs = P1).

## Cloud Agent (P0)

- Fichier : `.cursor/environment.json`.
- VM Ubuntu, Node ≥ 22.12, `npm ci` racine + functions.
- Secrets dashboard staging / public uniquement.
- App dans la VM, port 3000 forwardé (`bash scripts/cloud-agent-dev.sh`).
- Smoke : `bash scripts/cloud-agent-smoke.sh`.
- Mails / Discord : sink + dry-run.

## Staging hébergé

- Projet `sqyping-teamup-dev`, URL App Hosting staging.
- Recette humaine après merge. Pas de wipe par un agent.

## Production

- Projet `sqyping-teamup`. Hors périmètre des agents de développement.
- Release uniquement via `teamup-release-prod` et autorisation explicite.

## Builds vs staging

Les Builds clonent `main`. Un agent doit être lancé sur `staging` (`startingRef` / sélecteur de branche). Update stale builds = on, seuil 0 si possible.
