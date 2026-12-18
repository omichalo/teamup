---
name: teamup-ux-copy
description: >-
  Writes TeamUp UI microcopy for business users (treasurer, secretary, coach):
  PageHeader, empty states, helpers, toasts. Use when editing visible labels,
  auditing UX text, or after a technical pass left architecture jargon in the UI.
---

# Microcopy produit TeamUp

## Principle

The user reads **what they can do now**, not design history.

## Before locking copy

1. Job (validate, declare, export…)
2. Audience (métier role)
3. One idea per sentence
4. Zero meta (“by default”, “as discussed”, “X is on screen Y” unless that is the CTA)
5. Match tone of nearby screens

Examples table: `references/examples.md`.

## Gotchas

- Never document agent/human debate in the UI
- Filter chrome (“collapsed to save space”) is not user copy
- Do not mix API/Firestore checklists here — use `teamup-feature-slice`
- Errors stay useful without stack traces

## Related

Rule `.cursor/rules/20-ui-and-state.mdc` (Microcopy section).
