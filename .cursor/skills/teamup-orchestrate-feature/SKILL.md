---
name: teamup-orchestrate-feature
description: >-
  Orchestrates a multi-layer TeamUp feature: plan, explore, feature-slice,
  UX/UI polish, verify, optional review and ship-staging. Use for club epics
  spanning API + Firestore + UI, not for one-line fixes.
---

# Orchestrate feature TeamUp

## Contract

You are the **orchestrator**. Do not skip verify before claiming done. For tiny fixes, do not use this skill — implement directly.

## Flow

1. **Clarify / Plan** — Switch to Plan mode or write a short phased plan; gate with the user on risky domains (payments, roles, rules)
2. **Explore** — Task/explore subagent if the codebase area is unfamiliar; keep only the conclusion in the main thread
3. **Implement** — Apply `teamup-feature-slice` (vertical slice)
4. **Polish if UI** — `teamup-ux-copy` then `teamup-ui-modernity` (including page transitions)
5. **Verify** — `teamup-verify-flow` (localhost avant PR ; smoke staging après merge + rollout — do not claim done on checks alone)
6. **Review** (if user asks) — Bugbot / security-review skills
7. **Ship** (if user asks) — `teamup-ship-staging` ; prod groupée → `teamup-release-prod`
8. **Boîte à idées** — `teamup-idea-box-sync` throughout (link/create idea, `in_progress` while shipping; `released` + note métier only after prod App Hosting)

For multi-PR epics, prefer `teamup-rpi` to persist Research/Plan/Implement under `docs/rpi/`.

## Gotchas

- Do not horizontal-phase (all DB, then all API, then UI) unless forced by dependency
- Offload long searches to subagents to protect main context
- Stop and ask before destructive data or production-only operations
- After UI work: always smoke the touched flow in the Cursor browser on localhost before closing verify
- After merge to staging: smoke the same métier path on the staging URL (`teamup-verify-flow`)
- Never mark an idea `released` before prod rollout; never leave a shipped feature without an idea updated to `released`
