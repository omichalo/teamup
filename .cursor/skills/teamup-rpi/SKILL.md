---
name: teamup-rpi
description: >-
  Runs Research → Plan → Implement for large TeamUp club features with
  versioned docs under docs/rpi/{slug}/. Use for epics (memberships, payments,
  multi-PR workflows), GO/NO-GO research, or when the user asks for RPI.
---

# RPI TeamUp

## When

Large or ambiguous club work that needs a durable plan — not a 20-line bugfix.

## Layout

```
docs/rpi/{feature-slug}/
  REQUEST.md
  research/RESEARCH.md   # GO | NO-GO
  plan/PLAN.md
  implement/IMPLEMENT.md
```

Copy from `docs/rpi/_template/` then rename the folder.

## Phases

1. **Request** — capture user intent in `REQUEST.md`
2. **Research** — feasibility, existing patterns, risks → verdict GO/NO-GO in `RESEARCH.md`
3. **Plan** — phased vertical slices + acceptance checks in `PLAN.md`
4. **Implement** — execute with `teamup-feature-slice` / orchestrate; log progress in `IMPLEMENT.md`

## Gotchas

- Stop on NO-GO until the user revises scope
- Prefer vertical slices in the plan (tracer bullets)
- Keep docs short; link to code paths instead of pasting walls of text
- Small PRs still go through normal git flow (`teamup-ship-staging`) puis smoke staging (`teamup-verify-flow`)
- Production groupée : `teamup-release-prod` (version + notes + PR `staging` → `main`)
