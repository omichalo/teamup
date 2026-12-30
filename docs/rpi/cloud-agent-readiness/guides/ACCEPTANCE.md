# Critères de validation

## P0

- Environnement reconstruit sans Mac
- `node -v` ≥ 22.12, `npm ci`, `check`, `/api/health`
- CI PR staging : projet `sqyping-teamup-dev`
- Agent ouvre une PR vers `staging` et ne merge pas
- Aucun secret prod dans l’environnement cloud de dev
- Premier run cloud réel documenté (P0.8)

## P1

- Login + 1 parcours métier + 1 test d’autorisation négatif, local et cloud, sans Gmail
- P1.6 : job CI émulateurs ; scan dépendances functions vert
- P1.7 : skills cloud, QA, sécu, release + prompts
- P1.8 : aucun mail SMTP ni appel Discord réel depuis émulateur ou Cloud Agent

## P2

- Uniquement après constat que remote desktop + staging post-merge ne suffisent pas
