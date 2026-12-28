# Feature slice — checklist détaillée

1. **Périmètre** : une slice livrable (ex. workflow sans paiement, puis paiement).
2. **API** : `runtime = "nodejs"` si Firebase Admin / crypto / Node ; mutations cookie → `validateOrigin` ; données sensibles → `jsonNoStore` ; rate limit sur surfaces sensibles ; Zod ; codes HTTP cohérents.
3. **Rôles** : `AuthGuard` aligné avec `hasAnyRole` ; `/api/admin/*` = ADMIN only.
4. **Firestore** : `firestore.rules` + index composites ; moindre privilège.
5. **Paiement / webhook** : signature, idempotence, pas de secrets en logs.
6. **UI** : plafonds `check:file-sizes` ; primitives `components/ui/`.
7. **Microcopy** : skill `teamup-ux-copy`.
8. **Modernité** : règle `22-ui-modernity` + skill `teamup-ui-modernity`.
9. **Transitions** : `loading.tsx` feuille + squelette de la page cible ; `AuthGuard` avec le même fallback ; départ Stripe = écran d’attente ; retour Stripe = squelette destination. Ne pas laisser la page courante pendant le chargement.
10. **Qualité** : `npm run check:dev` en boucle ; `npm run check` avant push ; pas de TODO.
11. **Tests** : Jest sur la règle métier / handler risqué si le périmètre est couvert.

Docs : `docs/QUALITY_GATES.md`, `docs/SECURITY.md`.
