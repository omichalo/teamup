# Stratégie de tests

| Niveau | Quand | Quoi |
|--------|-------|------|
| Unitaire Jest | chaque PR | `npm test -- --ci` |
| Qualité | chaque PR | lint, types, file-sizes, page titles, build |
| Smoke P0 | Cloud Agent | health + `/` + `/login` |
| Staging hébergé | après merge | recette humaine du parcours |
| Seed émulateur | P1.2 | `npm run emulators:seed:smoke` — comptes synthétiques, boutique, login Auth |
| Recette P1.3 | login staging | comptes `@recette.teamup.test`, secrets dashboard, sans Gmail |
| Rules Firestore / Storage | P1.5 | `npm run test:rules` — émulateurs, projet `demo-teamup` |
| Playwright | P1.4 | `npm run test:e2e` — login, rôles, panier, navigation desktop/mobile, traces |
| CI émulateurs | P1.6 | job `Playwright, rules and emulators` |
| Mail / Discord | P1.8 | sink + dry-run sur émulateur et Cloud Agent |

Un build vert n’est pas une validation fonctionnelle.
P0 n’inclut pas Playwright. Les tests ne doivent pas dépendre de Gmail perso ni de données adhérents réelles.
