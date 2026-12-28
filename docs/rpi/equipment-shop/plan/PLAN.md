# Plan — equipment-shop

## Phases (vertical slices)

### Phase 1 — Catalogue et stock

- Acceptance: staff CRUD articles, import catalogue club, stock SKU et mouvements
- Files likely touched: `src/lib/equipment/*`, `src/app/api/club/equipment/*`, `/club/materiel/gestion`

### Phase 2 — Boutique adhérent

- Acceptance: vitrine, fiche, panier, commande, Mes commandes, réservation stock
- Files likely touched: `/club/materiel/*`, `src/components/equipment/*`

### Phase 3 — Commande pour un adhérent

- Acceptance: coach / admin / secrétaire choisissent un adhérent et commandent dans la même boutique

### Phase 4 — Paiement hybride

- Acceptance: Stripe Checkout montant exact, webhook `kind=equipment`, chèque/espèces, file impayés

### Phase 5 — Préparation, fournisseur, facture

- Acceptance: file staff, lot RG Sport, réception stock, PDF MAT + e-mail

### Phase 6 — Aide RG Sport

- Acceptance: recherche fiche publique pour préremplir un article, prix club inchangé

## Open questions

- Stock physique à confirmer avec Joffrey au moment de l’import
- Deux stocks de salles plus tard si besoin
