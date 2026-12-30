# TeamUp — carte agent

Comment travailler efficacement avec Cursor sur ce repo.

## Rules (`.cursor/rules/`)

| Toujours | Lazy (globs) |
|----------|----------------|
| `00` qualité / checks | `10` App Router → `src/app/**` |
| `80` extension club | `20` UI/state → `src/**/*.{ts,tsx}` |
| `90` git / PR / release | `21`–`22` tailles & modernité UI |
| | `30`–`50` Firebase client / rules / functions |
| | `60` API security → `src/app/api/**` |
| | `70` auth / rôles |

## Skills projet (`.cursor/skills/`)

| Skill | Quand |
|-------|--------|
| `teamup-feature-slice` | Nouvelle feature verticale (API + Firestore + UI) |
| `teamup-ux-copy` | Libellés UI métier |
| `teamup-ui-modernity` | Polish charte SQY Ping / responsive |
| `teamup-verify-flow` | Avant PR : check + health + smoke localhost ; après merge staging : smoke sur l’URL staging |
| `teamup-ship-staging` | Commit → push → PR vers **staging** ; après merge, smoke staging |
| `teamup-release-prod` | Release prod : lot staging, version, notes, PR `staging` → `main` |
| `teamup-idea-box-sync` | Boîte à idées : créer / suivre / fermer (`released` après prod) |
| `teamup-orchestrate-feature` | Gros chantier multi-couches |
| `teamup-rpi` | Research → Plan → Implement documenté |
| `teamup-cloud-agent` | Run Cloud Agent : partir de `staging`, preuves, PR, interdits prod |
| `teamup-qa-agent` | Passe QA indépendante : rules, Playwright, smoke, compte rendu |
| `teamup-security-agent` | Revue sécu : auth, rôles, rules, API, Stripe test, secrets |
| `teamup-release-agent` | Prépare la release prod sans merger ni déployer |

Skills Stripe : `.agents/skills/` (paiements / Connect).

## Cloud Agents

Les Cloud Agents managés lisent `AGENTS.md`, `.cursor/rules/`, `.cursor/skills/` et `.cursor/environment.json`.
Ils **ne** lisent **pas** `~/.cursor/mcp.json`, `~/.cursor/hooks.json`, ni le hook `sessionStart`.
Le serveur Next doit partir du terminal d’environnement (`bash scripts/cloud-agent-dev.sh`), pas du Mac.
Branche de travail : `staging`. Default GitHub : `main`. Détail : [`docs/rpi/cloud-agent-readiness/guides/ENVIRONMENTS.md`](docs/rpi/cloud-agent-readiness/guides/ENVIRONMENTS.md).
Aucun agent de développement ne déploie la prod, n’utilise `sk_live`, ni ne merge sans autorisation humaine.

## Firebase MCP

Ops Firebase à distance (Firestore, App Hosting, Auth, rules, deploy status) : préférer le MCP **`user-firebase`** quand il est `ready` **en local**. Ce MCP n’est pas automatiquement disponible dans le cloud. CLI / ADC (`firebase`, `gcloud`, `scripts/* --use-adc`) uniquement en fallback si le MCP est indisponible. Config locale : `~/.cursor/mcp.json` (binaire `firebase` en chemin absolu recommandé).

## Skills user (tous projets)

Dans `~/.cursor/skills/` : `session-hygiene`, `ship-pr`, `verify-change`, `agent-kit-scaffold`.

## Hooks

- Projet : relance dev-server + filet post-edit fail-open (`.cursor/hooks.json`)
- User : hooks globaux optionnels (`~/.cursor/hooks.json`) — absents du cloud
- Cloud : `sessionStart` / `sessionEnd` ne s’exécutent pas ; ne pas en dépendre pour démarrer Next

## Gros chantiers

Utiliser `teamup-rpi` → dossiers sous `docs/rpi/{feature}/`.

## Pedago

Ouvrir [`docs/agent-kit/presentation/index.html`](docs/agent-kit/presentation/index.html).
