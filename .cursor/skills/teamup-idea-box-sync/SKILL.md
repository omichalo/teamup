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

Every user-facing feature/fix that ships must be reflected in `appSuggestions` until **prod** App Hosting is live. Do not leave ideas stale at `received` while code is shipping.

## Source of truth = production only

- **Canonical project** : Firestore **`sqyping-teamup`**
- **Canonical UI** : `https://teamup.sqyping.fr/club/idees`
- **Link format** : `https://teamup.sqyping.fr/club/idees?id=<id>` (also OK in PR body)

**Do not** create or update product ideas on local (`localhost`) or `sqyping-teamup-dev` unless the user **explicitly** asks for a local/dev test idea. A local idea is invisible to the club and is not the product tracker.

## When the user starts from an idea URL / id

1. Prefer a **prod** URL (`teamup.sqyping.fr`). If they paste a local/dev id, recreate or migrate the tracker on **prod** and use that id going forward.
2. As soon as implementation starts → status **`in_progress`** (+ short `maintainerNote` if useful)
3. After PR merged to **staging** → keep **`in_progress`**; note PR / staging in `maintainerNote` or a comment if the product surface allows
4. After merge to **main** **and** App Hosting **prod** rollout confirmed → status **`released`**
5. Closing note (`maintainerNote`) must say **what shipped** in métier language (not agent meta)

## When the user asks for a feature/fix without an idea

1. **Create** (or find duplicate) a public idea on **prod** with a clear title + short description of the need
2. Link it in the PR body (`Idée: https://teamup.sqyping.fr/club/idees?id=…`)
3. Same status ladder: `planned` or `in_progress` → update regularly → **`released`** after prod

## Status ladder (product)

| Moment | Status |
|--------|--------|
| Triage / planned | `planned` or `reviewing` |
| Coding / PR open / on staging | `in_progress` |
| Live on prod App Hosting | `released` |
| Won't do | `declined` |

## How to update (prefer in order)

1. **Firebase MCP (`user-firebase`)** — default when the server is connected :
   - `firebase_update_environment` with `active_project: "sqyping-teamup"` (and `project_dir` = TeamUp root if needed)
   - Read / create / update via `firestore_get_document`, `firestore_add_document`, `firestore_update_document` on collection `appSuggestions`
   - On status change : append a coherent `statusHistory` entry (mirror `patchSuggestionAsMaintainer` in `src/lib/app-suggestions/store.ts`)
2. Maintainer PATCH via **prod** session only if already authenticated against `teamup.sqyping.fr` : `PATCH https://teamup.sqyping.fr/api/club/suggestions/[id]` with `scope: "maintainer"`, `{ status, maintainerNote }`
3. **Firestore Admin / ADC** (last resort if MCP is down) : `gcloud auth application-default login` then scripts with `--project sqyping-teamup --use-adc`
4. **Never** treat `sqyping-teamup-dev` / localhost API as the product idea store

## Release reminder

Closing an idea as `released` **before** prod App Hosting has rolled `main` is forbidden. Prefer MCP `apphosting_list_backends` (backend `teamup`, project `sqyping-teamup`, live branch `main`) or prod URL health after deploy.

## Related

- Ship: `teamup-ship-staging` then `teamup-release-prod` (PR `staging` → `main`, version, notes)
- Orchestrate: call this skill alongside ship / after prod
- After a grouped release: mark **every** idea in the lot `released`, not only the last one
