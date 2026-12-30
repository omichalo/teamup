# Environnement Cloud Agent TeamUp

Configuration versionnée : [`.cursor/environment.json`](../.cursor/environment.json).

Le schéma officiel reste [environment.schema.json](https://www.cursor.com/schemas/environment.schema.json). Grok Build lit ce fichier **uniquement** si l’environnement Cloud Agent pointe vers lui (`environment.json location`).

## Ce que fait le fichier

| Phase | Script | Rôle |
|-------|--------|------|
| Build `baseInstall` | `scripts/cloud-agent-base-install.sh` | Node ≥ 22.12, Java ≥ 21, `jq`, `lsof`, Firebase CLI |
| Build `install` | `scripts/cloud-agent-install.sh` | Réinstalle l’outillage si besoin, puis `npm ci` racine + `functions` |
| Start | `scripts/cloud-agent-start.sh` | Contrôle outils ; exige un projet Firebase non prod |
| Terminal | `bash scripts/cloud-agent-dev.sh` | Serveur Next sur le port 3000, mail sink + Discord dry-run |
| Clone | `singleBranch: false` | Permet de récupérer `staging` et les branches feature |

Smoke P0 (sans login) : `bash scripts/cloud-agent-smoke.sh` — `/api/health`, `/`, `/login`.

P1 seed émulateur (données synthétiques uniquement) : `npm run emulators` puis `npm run emulators:seed`. Les comptes live staging restent hors seed.

P1 tests : `npm run test:rules` et `npm run test:e2e` (émulateurs + comptes `@emulator.teamup.test`, sans Gmail).

P1.8 : un Cloud Agent n’envoie ni mail SMTP ni message Discord réel (`TEAMUP_MAIL_MODE=sink`, `TEAMUP_DISCORD_MODE=dry-run`). Si le dashboard lance encore `npm run dev`, poser aussi `TEAMUP_CLOUD_AGENT=true`.

Le hook `sessionStart` du dépôt **ne s’exécute pas** dans les Cloud Agents managés. Le serveur doit donc partir du terminal d’environnement, pas de `ensure-dev-server.sh`.

## Branche de travail vs Builds

- La branche GitHub par défaut reste `main` (décision produit).
- Les **Builds** clonent la branche par défaut du dépôt, donc `main`, sauf Build draft explicite.
- Un agent peut démarrer sur `staging` via le sélecteur de branche, l’API `startingRef: "staging"`, ou le réglage **Base branch** (branche source des PR).
- Tant que `.cursor/environment.json` n’est pas présent sur `main`, les Builds récurrents **ne lisent pas** la config commitée sur `staging`. Dans ce cas : copier les mêmes scripts dans le dashboard, ou merger la config vers `main` via le flux de release habituel.
- Activer **Update stale builds** avec un seuil `0` (ou le plus bas) pour éviter de réutiliser un snapshot obsolète.

## Console Grok Build (obligatoire)

Le fichier n’est lu que si l’environnement Cloud Agent pointe vers `.cursor/environment.json`.

1. Base branch des agents : `staging` (la default branch GitHub reste `main`).
2. `environment.json location` = fichier du dépôt, pas un snapshot personnel.
3. Builds : Update stale builds activé ; seuil `0` si disponible.
4. Variables d’environnement cloud : config **staging / locale**, jamais la prod.

## Variables minimales pour démarrer Next

Publiques : `NEXT_PUBLIC_FIREBASE_*` (projet `sqyping-teamup-dev`), `NEXT_PUBLIC_APP_URL`.  
Serveur : `APP_URL`, `CSRF_SECRET`.  
Admin local : credentials **dev** uniquement.

Comptes de recette P1.3 (Runtime Secrets, jamais Gmail perso) :
`TEAMUP_RECETTE_ADMIN_PASSWORD`, `TEAMUP_RECETTE_SECRETARY_PASSWORD`, `TEAMUP_RECETTE_TREASURER_PASSWORD`, `TEAMUP_RECETTE_COACH_PASSWORD`, `TEAMUP_RECETTE_PLAYER_PASSWORD`.
Emails : `admin|secretary|treasurer|coach|player@recette.teamup.test`.

Ne pas copier `.env.local` du Mac dans un snapshot. Ne jamais injecter `sqyping-teamup` ni une clé Stripe `sk_live`.
