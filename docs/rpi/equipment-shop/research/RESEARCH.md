# Research — equipment-shop

## Existing patterns

- Stripe Checkout adhésion : `src/lib/club-registration/stripe.ts`, webhook `src/app/api/stripe/webhook/route.ts`
- Recherche adhérent staff : `src/lib/camps/member-catalog.ts`
- Self-service + file staff : notes de frais `/club/notes-de-frais`
- PDF club : `src/lib/club-registration/payment-documents/`
- Upload Storage Admin : `src/lib/expenses/upload-attachment.ts`
- ADR-0012 : pas de matériel dans `clubRegistrations.payment`

## Risks

- Catalogue Excel : prix manquants, doublons, pas de photos
- RG Sport : pas d’API publique, lookup HTML fragile
- Stock Excel possiblement décalé du stock physique
- Webhook Stripe actuellement couplé aux dossiers d’adhésion

## Verdict

**GO**

### Why

Le besoin métier est clair, les briques TeamUp (auth, Stripe, PDF, Storage) existent, et le domaine peut être isolé. Le catalogue club (~115 articles) suffit pour une V1 ; RG Sport reste une aide back-office.
