---
name: teamup-ui-modernity
description: >-
  Polish UI TeamUp (pages, listes, fiches, dialogs) : modernité charte SQY Ping,
  responsive mobile/tablette, primitives PageHeader/SectionCard, sans changer le
  comportement. À utiliser pour une passe visuelle, un nouvel écran club, ou
  après une feature technique quand l’UI reste « brute ».
---

# Polish modernité UI TeamUp

## Quand appliquer

- Nouvel écran ou panneau club / admin / mon espace
- Passe « rendre plus joli / moderne » sans changer le comportement
- Revue responsive (mobile / tablette) d’un parcours existant
- Après une feature slice dont l’UI est encore minimale

## Principes

1. **Comportement inchangé** sauf bug UX évident (débordement, cible trop petite).
2. **Charte d’abord** : `src/theme/sqyping-theme.ts` + primitives `@/components/ui`.
3. **Alignement** sur les écrans déjà soignés du même domaine (ex. stages/camps, notes de frais).
4. **Mobile + tablette** : vérifier ~390 et ~768 (navigateur intégré si possible).

## Checklist de passe

### Structure

- [ ] `PageHeader` (eyebrow / title / subtitle / actions) — pas de `Typography h4` maison
- [ ] Contenu groupé dans `SectionCard` / `FilterCard` / `ResponsiveDialog`
- [ ] Onglets dans une surface paper bordée ; scrollable sur mobile
- [ ] Fichiers sous les plafonds (`check:file-sizes`) — extraire cartes / panneaux

### Listes

- [ ] Hover carte + meta lisible (chips dates / compteurs / statut)
- [ ] CTA pleine largeur sur `xs`, chevron si navigation
- [ ] Empty states via `Alert` (copy métier, skill `teamup-ux-copy`)

### Formulaires & actions

- [ ] Dates / horaires en row dès `sm`
- [ ] DialogActions empilées sur `xs`
- [ ] Filtre avec icône Search (`InputAdornment`)

### Responsive

- [ ] Pas de `scrollWidth > clientWidth`
- [ ] Boutons / chips wrap ; pas de rangée qui déborde
- [ ] Pointage / listes denses : bouton principal stretch sur mobile

## Références code

- Stages : `src/components/camps/CampStageListCard.tsx`, `CampDetailClient.tsx`, `CampAttendanceClient.tsx`, `CampPlayerCard.tsx`
- Notes de frais : `src/components/expenses/ExpenseClaimListItem.tsx`
- Règle permanente : `.cursor/rules/22-ui-modernity.mdc`
- Microcopy : skill `teamup-ux-copy`

## Hors scope

- Refactor large des écrans legacy hors sujet
- Nouveau design system parallèle au thème SQY Ping
- Changement de workflows métier « pour faire joli »
