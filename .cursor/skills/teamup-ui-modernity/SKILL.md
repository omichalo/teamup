---
name: teamup-ui-modernity
description: >-
  Polishes TeamUp UI to SQY Ping charter (PageHeader, SectionCard, responsive)
  without changing behavior. Use when the user asks for a visual pass, modern
  look, mobile/tablet fix, or after a feature slice leaves the UI looking raw.
---

# Modernité UI TeamUp

## Goals

- Match polished screens in the same domain (camps, expenses).
- Theme: `src/theme/sqyping-theme.ts` + `@/components/ui`.
- Behavior unchanged except clear UX bugs (overflow, tiny hit targets).

## Pass (summary)

Structure → lists → forms → transitions → responsive (~390 / ~768). Full checklist: `references/checklist.md`.

## Gotchas

- Do not invent a parallel design system or card soup in heroes
- Empty states need métier copy (`teamup-ux-copy`), not technical excuses
- Extract components before hitting `check:file-sizes` ceilings
- Skip large legacy refactors outside the requested surface
- Page transitions: target-page skeleton (or Stripe handoff), never keep the current page while the next one loads

## References

- Camps: `CampStageListCard`, `CampDetailClient`, `CampAttendanceClient`
- Expenses: `ExpenseClaimListItem`
- Rule: `.cursor/rules/22-ui-modernity.mdc`
