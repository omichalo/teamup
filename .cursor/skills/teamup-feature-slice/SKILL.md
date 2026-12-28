---
name: teamup-feature-slice
description: >-
  Delivers a vertical TeamUp feature slice (Next.js App Router, Firebase,
  API routes, club workflows) with security and size gates. Use when adding
  memberships, attendance, pricing, payments, admin pages, new
  src/app/api/** routes, Firestore collections, or any multi-layer club feature.
---

# Feature slice TeamUp

## Goals & constraints

- One **vertical** slice (DB + API + UI) that ships value — not horizontal phases.
- Extract alongside legacy screens; do not force big-bang refactors.
- Full checklist detail: `references/checklist.md`

## Order of work

1. Scope one PR-sized slice
2. API + auth roles alignment
3. Firestore rules/indexes if new data
4. UI primitives + microcopy + modernity + transitions (`loading.tsx`, squelette cible, handoff Stripe)
5. `npm run check:dev` → then `teamup-verify-flow` / ship

## Gotchas

- Never open Firestore wide “to make it work” — least privilege from day one
- `AuthGuard` roles must match API `hasAnyRole` exactly (admin routes stay ADMIN-only)
- Do not grow files listed in `scripts/legacy-oversized-files.json`
- Prefer `teamup-orchestrate-feature` for large multi-PR club epics; this skill is the per-slice engine
- Payments: trust webhook events, not browser return alone

## Related

- `teamup-ux-copy`, `teamup-ui-modernity`, `teamup-verify-flow`, `teamup-ship-staging`
- Rules: `60-api-security`, `70-auth-and-roles`, `80-club-platform-extension`
