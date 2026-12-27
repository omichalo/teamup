# Research — cloud-agent-readiness

Date d’audit : 2026-12-26. Sources : dépôt `staging`, GitHub `omichalo/teamup`, doc officielle Grok Build (`docs.grok.com`), doc Firebase App Hosting.

Les valeurs secrètes ne figurent pas ici.

## Verdict

**GO**, sous conditions.

Les Cloud Agents Grok Build existent, sont lançables depuis iOS / Android / web, et savent builder, tester, produire des artefacts et ouvrir une PR. TeamUp a déjà un socle local solide (rules, skills, CI, staging Firebase). L’autonomie cloud n’est **pas** encore opérationnelle : l’app n’est pas branchée aux émulateurs, le login de recette dépend de Gmail personnel, le MCP Firebase est local, et la CI GitHub des PR `staging` compile aujourd’hui avec la config Firebase **production**.

## Existing patterns

- Rules / skills / hooks projet : [AGENTS.md](../../../AGENTS.md), `.cursor/rules/`, `.cursor/skills/`, `.cursor/hooks.json`
- Qualité : `npm run check` / `check:dev`, Jest (312 fichiers `src/**/*.test.*`), CI `.github/workflows/ci.yml`
- Staging hébergé : `sqyping-teamup-dev`, App Hosting `teamup-staging`, branche live `staging`
- Prod : `sqyping-teamup`, branche live `main`
- Secrets locaux non versionnés : `.env.local`, `.env.staging`, fichier `*-firebase-adminsdk*.json`
- Recette actuelle : [teamup-verify-flow](../../../../.cursor/skills/teamup-verify-flow/SKILL.md) (localhost + staging + Gmail MCP)

## Capacités Grok Build vérifiées

Disponible aujourd’hui (doc officielle, pas une hypothèse) :

| Capacité | Preuve |
|----------|--------|
| Cloud Agents sur VM Ubuntu isolée | [Cloud Agents overview](https://docs.grok.com/build/agents-window/cloud-agent.md) |
| Lancement iOS / Android / web / API | [Mobile](https://docs.grok.com/build/agents-window/cloud-agent/mobile.md) |
| `.cursor/environment.json` toujours supporté | [Configuration in code](https://docs.grok.com/build/agents-window/cloud-agent/configuration-in-code) + [schema](https://www.cursor.com/schemas/environment.schema.json) |
| Scripts `baseInstall` / `install` / `start` / `terminals` | [Setup](https://docs.grok.com/build/agents-window/cloud-agent/setup.md) |
| Builds + snapshots + provenance `bld-...` | [Builds](https://docs.grok.com/build/agents-window/cloud-agent/builds.md) |
| Secrets dashboard : Environment Variable, Runtime Secret, Build Secret, HTTP Secret | [Secrets & network](https://docs.grok.com/build/agents-window/cloud-agent/security-network.md) |
| HTTP secrets | early access, Linux managed only — [HTTP secrets](https://docs.grok.com/build/agents-window/cloud-agent/http-secrets.md) |
| OIDC 5 min vers GCP / AWS / Azure | [OIDC](https://docs.grok.com/build/agents-window/cloud-agent/identity.md) |
| MCP cloud HTTP (recommandé) ou stdio | [Capabilities](https://docs.grok.com/build/agents-window/cloud-agent/capabilities.md) |
| Navigateur + computer use + remote desktop | Capabilities |
| Ports forwardés pour prévisualiser l’app de l’agent | Setup, section Preview |
| Hooks projet, sauf `sessionStart` / `sessionEnd` | [Hooks](https://docs.grok.com/build/agents-window/hooks.md) |
| Skills / rules / `AGENTS.md` lus dans le cloud | Best practices + setup |
| API Cloud Agents (`startingRef`, environnements, builds) | [API](https://docs.grok.com/build/agents-window/cloud-agent/api/endpoints.md) |
| Automations, Bugbot, Security Review | [Automations](https://docs.grok.com/build/agents-window/cloud-agent/automations.md) |

Limites vérifiées :

- Un environnement sauvé **n’lit** `.cursor/environment.json` que si son `environment.json location` pointe vers ce fichier. Un snapshot dashboard peut ignorer le dépôt.
- Ordre de résolution : environnement personnel > équipe > fichier repo.
- Les Builds clonent la **default branch** du dépôt. GitHub TeamUp : **`main`**, pas `staging`.
- Si `Update stale builds` est off, un run sur la default branch peut réutiliser le commit du Build.
- Les secrets ajoutés après le start d’un agent ne sont pas pris en compte.
- MCP local `~/.cursor/mcp.json` et hooks user `~/.cursor/hooks.json` : indisponibles dans le cloud.
- HTTP secrets : early access, pas encore créables via l’API.
- Grok Build Apps / preview Vercel ne remplacent pas App Hosting Firebase.
- Computer use d’équipe : documenté comme contrôle Enterprise.

Non vérifié depuis cette session (consoles, pas le dépôt) :

- Présence d’un environnement Cloud Agent déjà sauvé pour TeamUp
- Connexion GitHub App Grok Build
- Plan Grok Build (Cloud Agents : Premium+ / Teams / Enterprise)
- Secrets déjà saisis dans le dashboard Cloud Agents

## Audit dépôt — faits saillants

### Déjà versionné et utile

- Node `>=22.12.0`, functions `nodejs22`
- `npm ci` déjà utilisé en CI
- `.env.example` et `.env.staging.example`
- `.firebaserc` default = `sqyping-teamup-dev`
- App Hosting staging override dans `apphosting.staging.yaml`
- Protections de branche GitHub réelles sur `staging` et `main` : PR obligatoire, check `Lint, Type-check and Build`, `enforce_admins`, pas de force-push
- Secret scanning GitHub + TruffleHog + Gitleaks
- Scripts `smoke:web`, `ensure-dev-server.sh`, `emulators:smoke`

### Dépendances Mac / local

| Dépendance | Constat |
|------------|---------|
| `.env.local` | Présent, gitignoré, requis pour `next dev` / Admin SDK |
| Fichier service account dev | Présent localement, gitignoré, chemin relatif dans `.env.local` |
| MCP Firebase | `~/.cursor/mcp.json`, binaire nvm au chemin absolu Mac |
| Recette login | Comptes `olivier.michalowicz+…@gmail.com` + MCP Gmail |
| Firebase CLI 15.38.1, Java 17, `gh`, `jq`, `lsof` | Installés sur le Mac, absents du dépôt |
| Idea-box sync | Écrit dans Firestore **prod** `sqyping-teamup` |
| Skills user | `~/.cursor/skills/` hors dépôt |

### Blocages d’autonomie cloud

1. **Aucun branchement émulateur** dans `src/lib/firebase.ts` ni `firebase-admin.ts`. `firebase.json` n’a pas de bloc `emulators`. Local et staging partagent Firestore `sqyping-teamup-dev`.
2. **Fallback prod silencieux** : `firebase-admin.ts` retombe sur `sqyping-teamup` si le project id manque. `scripts/deploy-functions.js` défaut prod.
3. **CI staging → config prod** : variables GitHub `*_DEV` / `*_STAGING` **absentes**. Logs CI du 2026-12-26 (push `staging` et PR vers `staging`) : `NEXT_PUBLIC_FIREBASE_PROJECT_ID=sqyping-teamup`, `APP_URL=https://teamup.sqyping.fr`.
4. **Pas de garde `sk_live`**. La clé locale actuelle est de classe `sk_test` ; le code accepterait une clé live.
5. **Aucun Playwright**, aucun test de rules Firebase, aucune GitHub Environment.
6. **Skill verify-flow** exige un smoke navigateur et, pour le login, Gmail personnel.
7. **Hook `sessionStart`** ne tourne pas dans le cloud. Le start du serveur ne doit pas en dépendre.
8. **`ensure-dev-server.sh`** utilise `lsof` ; `ensure-dev-on-stop.sh` utilise `jq`. À installer dans l’image cloud.
9. **Branche GitHub par défaut = `main`**. Un agent cloud non configuré part de la prod git.
10. **Approbations PR = 0**. La doc dit « review approuvée » ; GitHub n’exige pas d’approbation humaine.
11. **Security Scan n’est pas un check requis**.
12. **`check:page-titles` absent de la CI**.
13. **Cloud Functions : 0 test**.
14. **App Hosting : Preview content = No** ([comparatif officiel](https://firebase.google.com/docs/app-hosting/product-comparison), 2026-12-18).

### Isolation Firebase aujourd’hui

| Niveau | Cible demandée | Réalité |
|--------|----------------|---------|
| Dev isolé | Emulator Suite + données synthétiques | Non branché. `npm run dev` parle à `sqyping-teamup-dev` live |
| Staging | `sqyping-teamup-dev` | Existe, partagé avec le Mac local |
| Prod | `sqyping-teamup` inaccessible aux agents | Accessible dès qu’un credential prod ou un fallback est présent. MCP local actuel est authentifié et voit l’alias `production` |

Les SDK Firebase JS 12 et Admin 14 supportent les émulateurs. TeamUp ne les appelle pas encore.

### Stripe / SMTP / Discord / FFTT

- Stripe : Checkout serveur, webhook, **pas** de refus `sk_live` hors prod
- SMTP : `src/lib/mailer.ts` envoie dès que `SMTP_*` est défini ; pas de mode sink / dry-run
- Discord : tokens dans l’env local ; un agent avec ces secrets parlerait au serveur configuré
- FFTT : `ID_FFTT` / `PWD_FFTT` locaux ; Functions secrets hors repo
- Compte GitHub Actions `FIREBASE_SERVICE_ACCOUNT` : documenté comme accès **aux deux** projets

## Matrice de compatibilité

Légende priorité : P0 mise en capacité, P1 industrialisation, P2 optimisation.

| Composant | Fonctionnement actuel | Cloud | Blocage | Risque | Adaptation | P | Validation |
|-----------|----------------------|-------|---------|--------|------------|---|------------|
| Rules `.cursor/rules` | Versionnées, always-on + lazy | Oui | Non | Faible | Aucune copie | P0 | Agent cloud cite les mêmes fichiers |
| Skills `.cursor/skills` | Versionnés | Oui | Recette Gmail / staging live | Moyen | Skill `teamup-cloud-agent` + adapter verify-flow | P0/P1 | Agent applique ship/verify sans Mac |
| Skills `.agents/skills` | Stripe + copies TeamUp non suivies | Partiel | Duplication | Faible | Unifier plus tard, sans casser Grok local | P1 | Un seul chemin de vérité |
| `AGENTS.md` | Carte locale | Oui | Pas de section cloud | Faible | Section cloud + staging | P0 | Agent cloud lit la section |
| Hooks projet | Relance `npm run dev` | Partiel | `sessionStart` ignoré en cloud | Moyen | `terminals` dans environment.json ; garder hooks pour le Mac | P0 | `/api/health` sans hook sessionStart |
| Hooks user | Optionnels Mac | Non | Home dir absent | Faible | Ne rien y mettre de critique | P0 | Cloud n’en dépend pas |
| MCP Firebase local | stdio + login perso | Non | Config hors repo, chemin nvm | Élevé | MCP cloud HTTP ou stdio staging-only ; jamais le login Mac | P0 | Agent cloud n’a pas le projet prod |
| MCP Gmail | Recette reset password | Non | Session perso | Élevé | Comptes de recette + mots de passe dashboard | P1 | Login Playwright sans Gmail |
| `package.json` / lock | `npm ci`, Node 22 | Oui | Image cloud Node inconnu | Moyen | `baseInstall` Node 22 | P0 | `node -v` ≥ 22.12 |
| Functions deps | `functions/package-lock.json` | Oui | Non | Faible | `npm ci` functions dans `install` | P0 | `functions:build` cloud |
| Next dev / build / check | Scripts npm | Oui | Env vars absentes | Élevé | Secrets/env cloud staging + émulateur | P0 | `check:dev` + health |
| Jest | 312 fichiers src, 0 functions | Oui | Pas d’e2e | Moyen | Conserver ; ajouter functions plus tard | P0/P1 | `npm test -- --ci` |
| Playwright | Absent | À créer | Pas de comptes auto | Élevé | P1 | CI + cloud |
| Emulators | Scripts smoke, pas de config app | Non | Pas de `connect*Emulator` | Élevé | P1 (socle P0 si on refuse staging live) | Suite emulator verte |
| `.env.example` | Complet | Oui | Valeurs hors repo | Moyen | Mapping dashboard, pas de copie Mac auto | P0 | App démarre sans `.env.local` |
| App Hosting | staging/`main` | N/A agents | Pas de preview PR | Moyen | Recette sur VM agent puis staging après merge | P0 | Preview via port forward |
| CI `ci.yml` | lint, sizes, tsc, test, build | Oui | Fallback prod ; page-titles absent | Élevé | Vars `*_DEV` + fail closed | P0 | Log CI = `sqyping-teamup-dev` |
| Security scan | TruffleHog, Gitleaks, audit | Oui | Non requis pour merge | Moyen | Rendre requis | P1 | Merge bloqué si scan rouge |
| Branch protection | PR + 1 check | Oui | 0 approval ; scan non requis | Moyen | Décision humaine | P0 | État GitHub documenté |
| Release | Skills + App Hosting | Local | Prod trop facile si credentials | Élevé | Interdit agents dev | P0 | Agent refuse deploy prod |
| Stripe | Checkout + webhook | Test local | Pas de garde live | Élevé | Refuser `sk_live` hors prod | P0 | Test unitaire garde |
| SMTP / Discord | Effets réels | Dangereux | Secrets locaux complets | Élevé | Pas ces secrets en P0 cloud, ou sink | P0 | Aucun mail/Discord réel en P0 |
| Idea box | Firestore prod | Non pour agents dev | Skill écrit en prod | Élevé | Cloud : commentaire PR seulement jusqu’à décision | P0 | Aucune écriture prod |
| Worktrees | Doc locale | Cloud = VM par agent | Faible | Isolation native cloud | P2 | 2 agents, 2 branches |
| Docs RPI / ADR | Présentes | Oui | Non | Faible | Ce dossier | P0 | Docs relues |

## Risks

- Compiler ou smoke CI contre le projet Firebase **production** (déjà observé en CI GitHub).
- Donner à un agent cloud le service account local ou le MCP Firebase authentifié : lecture/écriture staging **et** alias prod.
- Recette actuelle = reset de mots de passe via Gmail perso.
- Staging live partagé : un agent peut polluer les données de recette.
- Snapshot / environnement dashboard obsolète si le fichier repo n’est pas la source.
- Default branch `main` : PR cloud vers `main` si la base branch n’est pas `staging`.
- Merge sans review humaine (approvals = 0) + app mobile qui sait merger.
- Dépôt **public** : artefacts de test et captures ne doivent contenir ni secret ni donnée adhérent.
- `FIREBASE_SERVICE_ACCOUNT` GitHub trop large si un workflow est détourné.
- Idea-box sync depuis un agent cloud = écriture prod.

## Décisions déjà contraintes par l’existant

- Intégration = `staging`, prod = `main`
- Pas de baisse des gates
- Pas de copie automatique des secrets Mac
- Pas de prod dans ce chantier

## Mise à jour P0 (après audit)

Faits postérieurs à l’audit, sans réécrire l’état initial :

- PR CI : https://github.com/omichalo/teamup/pull/635
- Variables GitHub staging présentes ; `staging` exige une PR et la CI, sans approbation GitHub (seul mainteneur).
- Environnement versionné et gardes Firebase/Stripe : PRs 636 et 637.
- Premier run Cloud Agent réel : pas encore exécuté (consoles Grok).

## Why GO

Grok Build fournit déjà l’exécution cloud, le fichier d’environnement versionné, les secrets, le navigateur, les PR et le mobile. Les écarts TeamUp sont identifiés et traitables par lots. Le NO-GO ne s’appliquerait que si les Cloud Agents ou `environment.json` n’existaient pas : ce n’est pas le cas.
