# Plan — cloud-agent-readiness

Phase actuelle : **P1 industrialisation** (P1.6–P1.8). P0 livré. P1.1–P1.5 mergés sur staging. Arbitrages P0 tranchés le 2026-12-26.

## Architecture cible

```
Téléphone / web / Mac
        │
        ▼
Cloud Agent (VM isolée, branche depuis staging)
        │
        ├─ .cursor/environment.json  (Ubuntu, Node 22, npm ci, functions, Java, firebase-tools)
        ├─ secrets dashboard staging / emulator uniquement
        ├─ P0 : Next + Jest + check + smoke health (+ preview port 3000)
        ├─ P1 : Emulator Suite + seed synthétique + Playwright
        └─ PR vers staging  →  CI GitHub  →  merge humain  →  App Hosting staging
                                                              recette navigateur
Prod sqyping-teamup : hors de portée des agents de développement
```

Niveaux Firebase :

1. **Dev agent** : émulateurs + données synthétiques (cible P1 ; P0 peut smoke sans login métier)
2. **Staging** : `sqyping-teamup-dev`, comptes de recette, Stripe test, pas de wipe
3. **Prod** : agents de dev sans credentials, sans MCP, sans deploy

Previews PR App Hosting : **non supportées** nativement. Alternative P0/P1 : l’app tourne dans la VM, ports forwardés, remote desktop. P2 seulement si le besoin de recette hors VM est confirmé (Hosting preview channels ou projet Firebase dédié — coût et complexité).

## Ce qui est déjà disponible vs à créer

Déjà disponible : Cloud Agents, mobile, `environment.json`, secrets dashboard, OIDC, MCP cloud, browser, PR GitHub, CI, staging App Hosting, rules/skills.

À créer : fichier d’environnement, skill cloud, émulateurs branchés, seed, Playwright, comptes de recette, garde-fous prod/Stripe, vars CI staging, instructions console.

## Lots

### P0 — Mise en capacité

Objectif : un agent cloud clone `staging`, installe, `check`, health, smoke UI simple, ouvre une PR. Pas de paiement live, pas de mail réel, pas de prod.

| ID | Livrable | Code vs console | Effort | Bénéfice | Risque |
|----|----------|-----------------|--------|----------|--------|
| P0.1 | Corriger CI : vars `*_DEV`/`*_STAGING` + échec si absentes | Console GitHub + `.github/workflows/ci.yml` | S | Stop fallback prod | CI rouge jusqu’à saisie des vars |
| P0.2 | `.cursor/environment.json` + scripts Linux (`npm ci`, Node 22, Java, firebase-tools, jq, lsof) | Code | M | Rebuild sans Mac | Snapshot dashboard qui ignore le fichier |
| P0.3 | Base branch Cloud Agents = `staging` ; agents démarrés sur `staging` ; stale builds à 0 ou pull always | Console Grok | S | Pas de départ silencieux depuis `main` | Mauvais réglage dashboard |
| P0.4 | Secrets cloud **minimaux** staging/public + CSRF de dev ; aucun secret prod ; pas de copie auto Mac | Console | S | App boot | Secret trop large |
| P0.5 | Gardes code : plus de fallback `sqyping-teamup` ; refuser `sk_live` hors prod | Code | S | Fail closed | Régression locale si env incomplet |
| P0.6 | Adapter hooks/skills : start serveur hors `sessionStart` ; skill `teamup-cloud-agent` minimal ; verify-flow cloud | Code | M | Agent autonome | Divergence local/cloud |
| P0.7 | Interdire deploy / idea-box prod / merge auto dans les instructions cloud | Code | S | Prod intacte | Skill local idea-box toujours prod |
| P0.8 | Premier run cloud réel + preuves | Console + run | M | Critère de succès P0 | Compte / plan / GitHub App manquants |

Acceptance P0 :

- Environnement reconstruit sans Mac
- `node -v` conforme, `npm ci`, `check:dev`, `/api/health`
- CI d’une PR staging loggue `sqyping-teamup-dev`
- Agent ouvre une PR vers `staging`, ne merge pas
- Aucun secret prod dans le dashboard cloud de cet environnement

### P1 — Industrialisation

| ID | Livrable | Effort | Dépend de |
|----|----------|--------|-----------|
| P1.1 | `firebase.json` emulators + `connect*Emulator` client/admin | M | P0 |
| P1.2 | Seed synthétique, zéro donnée adhérent réelle | M | P1.1 |
| P1.3 | Comptes de recette staging + secrets dashboard (pas Gmail perso) | M | P0.4 |
| P1.4 | Playwright : auth, rôles, panier, navigation, desktop/mobile, traces | L | P1.1–P1.3 |
| P1.5 | Tests rules Firestore/Storage via emulator | M | P1.1 |
| P1.6 | CI : Playwright smoke + functions build déjà là ; scan sécu requis | M | P1.4 |
| P1.7 | Skill cloud complet + agents QA / sécu / release en skills + prompts | M | P0.6 |
| P1.8 | SMTP sink / Discord dry-run | M | P1.1 |

Acceptance P1 : parcours login + 1 parcours métier + 1 test d’autorisation négatif, local et cloud, sans intervention Gmail.

### P2 — Optimisation

- Preview par PR : seulement après constat que le remote desktop + staging post-merge ne suffisent pas
- Orchestration multi-agents via GitHub Issues/PR + automations Grok, pas un orchestrateur TeamUp
- Observabilité : dashboard Grok + GitHub Projects ; module TeamUp plus tard
- Déclenchement depuis la boîte à idées : chantier séparé
- OIDC GCP plutôt que clés de service account longue durée

## Quick wins (après validation)

1. Créer les variables GitHub staging manquantes (console)
2. Faire échouer la CI staging si ces vars manquent
3. Régler la base branch Cloud Agents sur `staging`
4. Ajouter `.cursor/environment.json` minimal
5. Retirer le fallback Admin `sqyping-teamup`
6. Garde `sk_live`

## Arbitrages tranchés

- Smoke P0 : health + pages publiques uniquement, pas de login staging live.
- `teamup-idea-box-sync` inchangé : écritures boîte à idées prod restent autorisées.
- `staging` : PR + CI obligatoires. Pas d’approbation GitHub : un seul mainteneur, GitHub refuse l’auto-review. Le merge reste humain ; un agent ne merge pas.
- Default branch GitHub : `main`. Base branch Cloud Agents : `staging`.
- P0 autorisé : CI, environnement, gardes, skill/docs. Pas de prod.

## Open questions restantes (consoles)

- Environnement Cloud Agent déjà créé pour ce repo ?
- Plan Grok Build et GitHub App déjà connectés ?
- Secrets cloud déjà saisis (staging uniquement) ?

## Hors implémentation immédiate

Ne pas merger, ne pas déployer, ne pas provisionner la prod, ne pas coller les secrets Mac dans le dashboard sans inventaire et rotation.
