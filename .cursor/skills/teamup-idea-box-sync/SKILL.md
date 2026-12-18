---
name: teamup-idea-box-sync
description: >-
  Keeps the TeamUp boîte à idées (appSuggestions) in sync with implementation:
  create or link an idea for feature/fix work, update status through ship,
  mark released after production App Hosting rollout. Use whenever implementing
  from /club/idees, shipping a feature/fix, or closing work after prod deploy.
---

# Boîte à idées — sync cycle de vie

## Contract

Every user-facing feature/fix that ships must be reflected in `appSuggestions` (collection Firestore, UI `/club/idees`) until **prod** is live. Do not leave ideas stale at `received` while code is shipping.

## When the user starts from an idea URL / id

1. Read the idea (title, description, id) and keep the id in the thread
2. As soon as implementation starts → status **`in_progress`** (+ short `maintainerNote` if useful)
3. After PR merged to **staging** → keep **`in_progress`**; note PR / staging in `maintainerNote` or a comment if the product surface allows
4. After merge to **main** **and** App Hosting **prod** rollout confirmed → status **`released`**
5. Closing note (`maintainerNote`) must say **what shipped** in métier language (not agent meta)

## When the user asks for a feature/fix without an idea

1. **Create** (or find duplicate) a public idea in the boîte with a clear title + short description of the need
2. Link it in the PR body (`Idée: /club/idees?id=…`)
3. Same status ladder: `planned` or `in_progress` → update regularly → **`released`** after prod

## Status ladder (product)

| Moment | Status |
|--------|--------|
| Triage / planned | `planned` or `reviewing` |
| Coding / PR open / on staging | `in_progress` |
| Live on prod App Hosting | `released` |
| Won't do | `declined` |

## How to update (prefer in order)

1. Maintainer PATCH via app session if available: `PATCH /api/club/suggestions/[id]` with `scope: "maintainer"`, `{ status, maintainerNote }`
2. Else Firestore Admin / REST on the correct project:
   - Local/staging ideas: `sqyping-teamup-dev`
   - Prod ideas (`teamup.sqyping.fr`): **`sqyping-teamup`**
3. Always append coherent `statusHistory` when writing status directly (mirror `patchSuggestionAsMaintainer`)

## Release reminder

Closing an idea as `released` **before** prod App Hosting has rolled `main` is forbidden. Confirm backend `teamup` on project `sqyping-teamup` (live branch `main`) or prod URL health after deploy.

## Related

- Ship: `teamup-ship-staging` then release PR `staging` → `main`
- Orchestrate: call this skill alongside ship / after prod
