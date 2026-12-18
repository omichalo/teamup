---
name: teamup-verify-flow
description: >-
  Verifies TeamUp changes with check:dev/check, /api/health, and integrated
  browser UI smoke when the UI changed. Use before opening a PR, after a feature
  slice, when the user asks to prove it works, or after npm check / push concerns.
---

# Verify flow TeamUp

## Steps

1. Prefer `npm run check:dev` while the Next dev server may be running; use `npm run check` when preparing to push
2. Hit `http://localhost:3000/api/health` — if down, `npm run dev:ensure`
3. **Integrated browser smoke (required when UI changed)** — use the Cursor browser MCP on `http://localhost:3000`:
   - Open the touched flow (one path is enough)
   - Interact with the primary control(s) you changed (click, type, toggle)
   - Confirm the expected visual/state outcome via snapshot and/or screenshot
   - If login blocks you: ask the user to connect in that browser tab, then continue — do **not** mark UI OK without a real pass
   - Pure API/lib/rules-only changes with no visible surface: UI may be `skip` with an explicit reason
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
- Do not claim UI OK if you only ran checks or skipped the browser without a non-UI reason
- Hooks may restart the dev server after `check`/`push` — wait before health / browser
- Prefer this skill over generic `verify-change` inside TeamUp
