---
name: teamup-cloud-agent
description: >-
  Standard operating procedure for a TeamUp Cloud Agent: start from staging,
  reuse existing rules and skills, verify with objective proofs, open a PR to
  staging, and refuse production or live-payment operations. Use when the run
  is a managed Cloud Agent, when the user asks to develop from phone/web, or
  when local Mac assumptions (sessionStart, ~/.cursor, Gmail recette) do not apply.
---

# Cloud Agent TeamUp

Socle commun : rules `.cursor/rules/`, skills `.cursor/skills/`, `AGENTS.md`.
Ne pas dupliquer ces instructions. Ce skill décrit uniquement les écarts cloud.

## Initialiser

1. Confirmer que le run est un Cloud Agent managé (VM Linux, pas le Mac).
2. `git fetch origin staging` puis partir de `origin/staging`. Créer `feature/*`, `fix/*`, `chore/*` ou `docs/*`.
3. Vérifier `node -v` (≥ 22.12), `npm ci` déjà fait par l’environnement, sinon `bash scripts/cloud-agent-install.sh`.
4. Le hook `sessionStart` **ne tourne pas** en cloud. Si `/api/health` est down : lancer `bash scripts/cloud-agent-dev.sh` (terminal d’environnement) puis `bash scripts/cloud-agent-smoke.sh`.
5. Lire `NEXT_PUBLIC_FIREBASE_PROJECT_ID`. S’il vaut `sqyping-teamup` ou s’il manque : **stop**.
6. Vérifier l’isolation des effets de bord : `TEAMUP_MAIL_MODE=sink`, `TEAMUP_DISCORD_MODE=dry-run`. Un Cloud Agent n’envoie ni mail ni message Discord réel.

## Environnements de test

| Besoin | Cible | Preuve |
|--------|--------|--------|
| Dev isolé | Émulateurs + seed `@emulator.teamup.test` | `npm run test:rules`, `npm run test:e2e` |
| Recette staging | `sqyping-teamup-dev` + `@recette.teamup.test` | login `/login`, secrets dashboard |
| Prod | inaccessible | stop |

Le live `sqyping-teamup-dev` reste le défaut hors flag émulateur. Les tests Playwright / rules n’utilisent jamais staging live ni Gmail.

## Développer

- Appliquer les skills métier existants (`teamup-feature-slice`, UX, UI, RPI, orchestrate).
- Qualité : `npm run check` avant push. Un build vert n’est **pas** une validation fonctionnelle.
- Smoke public : `health` + `/` + `/login`.
- P1 : `npm run test:rules` et `npm run test:e2e` sur émulateurs ; recette staging via `@recette.teamup.test` et Runtime Secrets dashboard, jamais une session Mac déjà ouverte, jamais Gmail perso.
- Compte rendu : format du skill `teamup-qa-agent` dès qu’une preuve fonctionnelle est demandée.

## Preuves

Compte rendu obligatoire :

- demande, changements, fichiers
- tests réussis / échoués / non réalisés + justification
- captures avant/après si UI
- risques, URL de PR, état CI
- points humains

Ne jamais présenter un contrôle non exécuté comme réussi.

## Pull request

Suivre `teamup-ship-staging` : PR vers **`staging`**, jamais de push direct sur `staging` ou `main`.
Ne **pas** merger. Attendre CI verte. Le merge reste un geste humain du mainteneur, après relecture.

## Interdit

- Deploy, rules, indexes, secrets ou données **production** (`sqyping-teamup`, `teamup.sqyping.fr`)
- Clé Stripe `sk_live` / `rk_live`
- Reset / wipe massif de staging
- Copier `.env.local` ou un JSON admin du Mac
- MCP Firebase local / login Mac
- Mails, Discord ou FFTT de prod
- `TEAMUP_MAIL_MODE=live` ou `TEAMUP_DISCORD_MODE=live` sur un Cloud Agent
- Présenter `npm run check` comme smoke UI

## Humain obligatoire

- Merge de PR
- Secrets dashboard, base branch, Builds, MCP cloud
- Recette métier sur staging hébergé
- Release `staging` → `main`
- Rendre un check CI requis dans GitHub

## Blocage

S’arrêter, décrire le manque (secret, CI, accès), et laisser la PR en draft ou ouverte. Ne pas contourner une garde fail-closed.

## Related

- Environnement : `docs/CLOUD_AGENT_ENVIRONMENT.md`
- Verify : `teamup-verify-flow`
- QA / sécu / release : `teamup-qa-agent`, `teamup-security-agent`, `teamup-release-agent`
- Prompts : `docs/rpi/cloud-agent-readiness/guides/PROMPTS.md`
- Idées : `teamup-idea-box-sync` reste autorisé comme en local (décision P0) ; ne jamais marquer `released` avant prod
