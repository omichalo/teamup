---
name: teamup-ship-staging
description: >-
  Ships TeamUp work via Conventional Commits and a PR targeting staging.
  Use when the user asks to commit, push, open a PR, or ship to staging.
  Never push feature work directly to staging or main.
---

# Ship to staging (TeamUp)

## Flow

1. Ensure branch `feature/*` or `fix/*` (create if on main/staging)
2. `npm run check` — fix failures
3. Commit (HEREDOC, Conventional Commits) — no secrets, no `--no-verify`
4. `git push -u origin HEAD`
5. `gh pr create --base staging` with Summary + Test plan
6. Return PR URL; remind: merge only after CI / review

## Gotchas

- Integration branch is **staging** (App Hosting dev); `main` is production release only
- Align with `.cursor/rules/90-pr-and-release.mdc`
- After push, confirm health via `teamup-verify-flow` if hooks restarted the server
- Prefer small focused PRs
- Sync boîte à idées via `teamup-idea-box-sync` (status `in_progress` while shipping; `released` only after **prod** App Hosting on `main`, confirmed via Firebase MCP when available)
- Production release (lot, version, notes) : skill `teamup-release-prod`, pas ce skill
