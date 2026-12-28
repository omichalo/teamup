# Plan — equipment-shop-public

## Décisions validées

- URL : `/club/materiel` (vitrine, fiche, panier publics) ; `/club/materiel/commande`, `/commandes`, `/gestion` authentifiés
- Adhérent : saison active, statut `paid` ou `approved`
- Compte sans adhésion : consultation et panier oui, finalisation non ; le staff commande pour un adhérent éligible
- Stock public sans quantité exacte
- Prix barré seulement si prix public strictement supérieur au tarif club
- Menu TeamUp conservé

## Phases (vertical slices)

### Lot 0 — Prix barrés

- Acceptance: prix public barré seulement s’il dépasse le tarif club ; économie visible sur la fiche et dans le panier ; saisie back-office inchangée
- Files likely touched: `src/lib/equipment/public-price.ts`, `EquipmentShopPrice`, fiche, panier, ADR-0023

### Lot 1 — Catalogue public, session conservée

- Acceptance: fiche ouvrable sans compte ; coach connecté voit le même catalogue et Gestion ; `/club/materiel/gestion` redirige encore vers la connexion
- Files likely touched: `middleware.ts`, pages catalogue, `src/app/api/shop/equipment/*`, `toPublicProducts`

### Lot 2 — Panier autonome

- Acceptance: panier anonyme conservé après connexion ; plus de sélecteur de destinataire avant le catalogue
- Files likely touched: `use-equipment-cart.ts`, `EquipmentShopChrome`, fiche, panier

### Lot 3 — Finalisation adhérent

- Acceptance: sans adhésion, pas de commande ; parent / coach commandent pour un adhérent éligible ; `POST /orders` refuse l’anonyme
- Files likely touched: `src/app/club/materiel/commande`, `orders/route.ts`, `eligibility.ts`, `resolve-beneficiary.ts`

### Lot 4 — Apparence et mobile

- Acceptance: sur 390 px, articles visibles tôt ; tarif club lisible ; menu TeamUp intact
- Files likely touched: vitrine, chrome boutique, `featured`

### Lot 5 — Finition, docs, staging

- Acceptance: titres, squelettes, ADR à jour, tests, `check`, smoke local puis staging

## Open questions

- Aucune après validation du 25/12/2026
