---
name: teamup-verify-flow
description: >-
  Verifies TeamUp changes with check:dev/check, /api/health, and optional UI
  smoke. Use before opening a PR, after a feature slice, when the user asks to
  prove it works, or after npm check / push concerns.
---

# Verify flow TeamUp

## Steps

1. Prefer `npm run check:dev` while the Next dev server may be running; use `npm run check` when preparing to push
2. Hit `http://localhost:3000/api/health` — if down, `npm run dev:ensure`
3. Optional browser path only if user asked or UI changed (one flow, e.g. expenses)
4. Report:

```
## Verify TeamUp
- check:dev|check: OK|KO
- health: OK|KO
- UI: OK|KO|skip
- notes: …
```

## Gotchas

- Do not claim green on failed lint/type/file-size
- Hooks may restart the dev server after `check`/`push` — wait before health
- Prefer this skill over generic `verify-change` inside TeamUp
