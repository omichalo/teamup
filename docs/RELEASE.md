# Releases TeamUp

Guide pour livrer **plusieurs évolutions** en production, avec **version** et **note de release**.

Les agents suivent le skill `teamup-release-prod`. Ce document est le mode d’emploi humain.

## Vue d’ensemble

```
idée / besoin
    → branche feature/* ou fix/*
    → PR vers staging          → App Hosting dev
    → validation métier
    → passe Dependabot (alertes / PR sur main) + proposition
    → bumps retenus via PR vers staging
    → préparation version + CHANGELOG sur staging
    → PR staging → main        → App Hosting prod
    → tag + GitHub Release
    → idées du lot en « Disponible »
```

| Environnement | Branche | URL |
|---------------|---------|-----|
| Dev / recette | `staging` | https://teamup-staging--sqyping-teamup-dev.us-east4.hosted.app |
| Production | `main` | https://teamup.sqyping.fr |

Ne jamais pousser une évolution directement sur `staging` ou `main`.

## 1. Faire une évolution

Une évolution = une branche + une PR vers `staging`. On en accumule autant que nécessaire avant une release.

1. Partir de `staging` à jour :
   ```bash
   git checkout staging
   git pull origin staging
   git checkout -b feature/nom-court
   ```
   Correctif : `fix/nom-court`. Kit / docs : `chore/nom-court`.
2. Développer, puis demander à l’agent :  
   `Applique teamup-verify-flow puis teamup-ship-staging`.
3. Attendre la CI, relire, merger la PR sur `staging`.
4. Vérifier le parcours sur l’URL staging (smoke métier, pas seulement localhost).

Répéter pour chaque évolution. Les idées club restent `in_progress` tant que ce n’est pas en prod.

## 2. Préparer une release groupée

Quand le lot sur staging est bon :

1. Demander : `Prépare une release prod TeamUp`  
   L’agent applique `teamup-release-prod`.
2. Relire l’inventaire (`npm run release:inventory`) : tout ce qui est sur staging et pas encore en prod part **dans la même release**.
3. Relire la passe Dependabot (`npm run release:dependabot`) : alertes et PR encore ouvertes vers `main`.
   - Dependabot reste sur `main` ; on ne merge **pas** ces PR dans `main`.
   - Pour chaque paquet : intégrer dans cette release, reporter, relire, ou ignorer.
   - Les bumps retenus passent par une PR vers `staging`, pour être recettés avec le lot.
   - Rien n’est intégré sans accord.
   - Vérifier que chaque évolution du lot a déjà été smokée sur staging.
4. Valider la version proposée :
   - `0.2.0` s’il y a au moins une nouveauté
   - `0.1.1` si ce ne sont que des correctifs
5. Relire la note de release (langage club : secrétariat, trésorerie, coachs).
6. Merger la PR de version / changelog vers `staging` s’il y en a une, ainsi que la PR des bumps Dependabot retenus.

## 3. Déployer en production

1. Ouvrir / faire ouvrir la PR `staging` → `main`  
   Titre : `release: X.Y.Z — résumé court`  
   Corps : la note de release + plan de test.
2. Attendre la CI, merger.
3. Le merge sur `main` déclenche App Hosting prod.
4. Contrôles après déploiement :
   - `https://teamup.sqyping.fr/api/health` doit renvoyer `"version": "X.Y.Z"`
   - les parcours du lot ont déjà été smokés sur staging ; en prod, health + smoke connecté seulement si une session est disponible
   - Firestore / Storage / Functions prod si ces fichiers ont changé
5. Tag `vX.Y.Z` + GitHub Release avec la même note.
6. Passer les idées du lot à `released` / Disponible.

Dire ensuite à l’agent : `Finalise la release X.Y.Z` pour les étapes 4 à 6.

## 4. Hotfix urgent

1. Branche `hotfix/*` depuis `staging` (ou `main` si staging contient un lot non prêt).
2. PR vers `staging`, validation courte.
3. Release **correctif** (`x.y.Z+1`) avec le même rituel version + note + PR `staging` → `main`.

Si staging contient d’autres évolutions non validées, ne pas les emporter : isoler le hotfix, ou reporter la release groupée.

## Commandes utiles

```bash
npm run release:inventory          # commits / PR / suggestion de version
npm run release:dependabot         # alertes / PR Dependabot + proposition
npm run release:dependabot --silent -- --json
curl -s https://teamup.sqyping.fr/api/health
```

Voir aussi [`.github/GIT_WORKFLOW.md`](../.github/GIT_WORKFLOW.md) et le skill `.cursor/skills/teamup-release-prod/SKILL.md`.
