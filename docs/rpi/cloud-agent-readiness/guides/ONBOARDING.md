# Checklist d’intégration d’un Cloud Agent

- [ ] Plan Grok avec Cloud Agents + GitHub App sur `omichalo/teamup`
- [ ] Environnement `teamup-staging` lit `.cursor/environment.json`
- [ ] Base branch = `staging` ; default GitHub reste `main`
- [ ] Update stale builds activé
- [ ] Secrets : projet `sqyping-teamup-dev`, `sk_test`, CSRF de dev ; aucun secret prod
- [ ] P1.3 : Runtime Secrets `TEAMUP_RECETTE_*_PASSWORD` présents ; pas de Gmail perso
- [ ] P1.4 / P1.5 : `npm run test:e2e` et `npm run test:rules` verts sur émulateurs
- [ ] MCP Firebase cloud absent ou staging-only
- [ ] Premier run : install, `node -v`, `check`, smoke P0, PR vers `staging`
- [ ] Aucun merge automatique
