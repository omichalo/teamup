# Modernité UI — checklist

### Structure

- [ ] `PageHeader` (eyebrow / title / subtitle / actions)
- [ ] `SectionCard` / `FilterCard` / `ResponsiveDialog`
- [ ] Tabs in bordered paper; scrollable on mobile
- [ ] Under file-size ceilings

### Listes

- [ ] Hover + readable meta chips
- [ ] Full-width CTA on `xs`; chevron if navigates
- [ ] Empty via `Alert` + métier copy

### Formulaires

- [ ] Dates/times row from `sm`
- [ ] DialogActions stacked on `xs`
- [ ] Search adornment on filters

### Transitions

- [ ] `loading.tsx` on the leaf route, skeleton matches the target page
- [ ] `AuthGuard` `loadingFallback` uses that same skeleton
- [ ] Client loading reuses the skeleton; no lone page-level `CircularProgress`
- [ ] Leaving for Stripe shows a payment handoff; return shows the destination skeleton
- [ ] Current page is not left on screen during navigation

### Responsive

- [ ] No horizontal overflow
- [ ] Chips/buttons wrap
- [ ] Primary action stretches on dense mobile lists
