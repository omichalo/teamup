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

## P2

- Uniquement après constat que remote desktop + staging post-merge ne suffisent pas
