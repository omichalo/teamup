# Request — cloud-agent-readiness

## Intent

Mettre TeamUp en capacité de développement agentique cloud : un agent distant peut initialiser l’environnement, compiler, tester, produire des preuves et ouvrir une PR vers `staging`, sans Mac allumé et sans exposer la production ni les données du club.

## Out of scope

- Mise en production et toute modification de données, règles, secrets ou infra `sqyping-teamup`
- Copie automatique des secrets du Mac vers le cloud
- Intégration boîte à idées → déclenchement d’agents (P2, plus tard)
- Tableau de bord de pilotage dans TeamUp (P2)
- Environnements App Hosting éphémères par PR (P2, après preuve que le besoin existe)

## Constraints

- Conserver le workflow `feature/*` → `staging` → `main`
- Ne pas baisser les gates qualité / sécurité actuels
- Compatibilité développement local Mac
- Branche de référence cloud : `staging`
- P0 en cours : PRs distinctes vers `staging`, pas de merge automatique, pas de prod
- Aucune valeur secrète dans la documentation, les logs ou le chat

## Success signal

Mac éteint, agent cloud lancé depuis un téléphone, fonctionnalité développée, preuves de tests, PR conforme vers `staging`, recette navigateur mobile, reprise possible depuis un autre terminal.
