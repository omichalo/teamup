---
name: teamup-verify-flow
description: >-
  Verifies TeamUp changes with check:dev/check, /api/health, localhost UI smoke,
  and staging smoke after App Hosting rollout. Use before opening a PR, after a
  merge to staging, when the user asks to prove it works, or after a release lot
  is on staging.
---

# Verify flow TeamUp

Deux temps distincts :

1. **Avant PR** — checks + smoke **localhost**
2. **Après merge `staging` + rollout App Hosting** — smoke **staging** du parcours métier

Ne pas remplacer l’un par l’autre. Un smoke local OK ne vaut pas validation staging.

URL staging : `https://teamup-staging--sqyping-teamup-dev.us-east4.hosted.app`

## Avant PR (localhost)

1. Prefer `npm run check:dev` while the Next dev server may be running; use `npm run check` when preparing to push
2. Hit `http://localhost:3000/api/health` — if down, `npm run dev:ensure`
3. **Integrated browser smoke** on `http://localhost:3000` when the change has a visible or métier surface:
   - Open the touched flow (one path is enough)
   - Interact with the primary control(s)
   - Confirm the expected visual/state outcome via snapshot and/or screenshot
   - If the change adds or edits a parcours: navigate between its pages and confirm the target skeleton (or Stripe handoff) appears instead of the current page
   - Si la connexion bloque : se connecter soi-même (voir **Connexion de recette**), puis continuer — ne **pas** marquer l’UI OK sans parcours réel
   - Pure docs/kit with no runtime surface: UI may be `skip` with an explicit reason

## Après staging (obligatoire dès que le code est en ligne sur staging)

À faire quand l’utilisateur merge (ou demande de merger) vers `staging`, après une release prep mergée, ou avant d’ouvrir une PR prod :

1. Attendre le rollout App Hosting staging (`sqyping-teamup-dev` / backend `teamup-staging`)
2. `curl -sS https://teamup-staging--sqyping-teamup-dev.us-east4.hosted.app/api/health` → `ok: true` (et la version attendue si déjà bumpée)
3. Smoke navigateur sur l’URL **staging** du parcours du lot (pas seulement localhost) :
   - UI, workflow, e-mail, rôle, ou donnée : rejouer le geste métier
   - Vérifier aussi l’effet hors écran si c’est le sujet (ex. destinataire d’un mail)
   - Nettoyer les données de test créées pendant le smoke
4. Si la connexion bloque : se connecter soi-même (voir **Connexion de recette**), puis continuer — ne **pas** marquer le smoke OK sans parcours réel
5. Un changement API/lib sans nouvel écran n’autorise **pas** `skip` si le comportement métier se vérifie sur staging

## Connexion de recette

Localhost et staging partagent le projet Firebase `sqyping-teamup-dev`. Si le smoke exige une session :

1. Utiliser les comptes dédiés `@recette.teamup.test` (admin, secretary, treasurer, coach, player)
2. Lire le mot de passe depuis `TEAMUP_RECETTE_*_PASSWORD` (`.env.recette.local` en local, Runtime Secret dashboard en cloud)
3. Se connecter sur `/login` de l’URL en cours de smoke
4. Ne **pas** utiliser Gmail perso, ni les alias `olivier.michalowicz+…@gmail.com`
5. Ne **pas** réinitialiser les comptes **prod** du club (`sqyping-teamup` / `teamup.sqyping.fr`)
6. Ne **pas** recopier le mot de passe dans le chat, les logs ou le rapport
7. Si le secret manque : s’arrêter et demander à l’humain de le fournir hors chat ; ne pas basculer vers Gmail

## Cloud Agent (P0)

`sessionStart` ne démarre pas Next. Utiliser le terminal d’environnement ou `bash scripts/cloud-agent-dev.sh`, puis `bash scripts/cloud-agent-smoke.sh`.
P0 cloud : `check` + `/api/health` + pages publiques (`/`, `/login`). Pas de login staging live, pas de Gmail perso.
Un `npm run check` vert ne vaut pas smoke UI. Si le parcours métier n’a pas été joué : `UI: skip` avec la raison P0, jamais `OK`.

## P1 — émulateurs

`npm run test:rules` puis `npm run test:e2e` : login synthétique, rôles, panier, navigation. Pas de Gmail, pas de staging live pour ces deux commandes.

## Report

```
## Verify TeamUp
- check:dev|check: OK|KO
- health: OK|KO
- UI localhost: OK|KO|skip
- staging: OK|KO|pending
- notes: …
```

`staging: pending` seulement si la PR n’est pas encore mergée / le rollout n’est pas fini.

## Gotchas

- Do not claim green on failed lint/type/file-size
- Do not claim UI OK if you only ran checks or skipped the browser without a non-runtime reason
- Login bloquant n’est plus un motif pour s’arrêter : appliquer **Connexion de recette**
- Ne jamais réinitialiser un compte prod du club pour un smoke
- Hooks may restart the dev server after `check`/`push` — wait before health / browser
- Prefer this skill over generic `verify-change` inside TeamUp
- Staging smoke is part of ship/release, not optional « if I have time »
- Cloud : jamais Gmail perso ; login via comptes `@recette.teamup.test` et secrets dashboard
