# Implement — equipment-shop

## Progress

| Phase | Status | Notes / PR |
|-------|--------|------------|
| 1 Catalogue et stock | done | Catalogue club, stock SKU, mouvements, import Excel |
| 2 Boutique adhérent | done | Vitrine, fiche, panier, pay_later, Mes commandes |
| 3 Commande pour un adhérent | done | Coach / admin / secrétaire + dossiers liés |
| 4 Paiement hybride | done | Stripe Checkout montant exact, webhook, chèque/espèces |
| 5 Préparation, fournisseur, facture | done | File staff, lots RG Sport, PDF MAT figé, reçu RMT, avoir AVM, PDF joints aux mails |
| 6 Aide RG Sport | done | Recherche sitemap + préremplissage, prix club inchangé |
| 7 Export Sage matériel | done | MAT/RMT/AVM dans le ZIP saison, ventes 707000 |

## Deviations from plan

- Historique Excel (factures / 609 lignes) non importé, comme prévu en V1.
- Photos produit : upload staff + visuel de rayon si aucune photo.

## Follow-ups

- Confirmer le stock physique avec Joffrey
- Photos produit : import RG Sport pour les correspondances sûres, puis ajout manuel
- Photos restantes à compléter à la main (marques ou libellés absents du catalogue RG Sport)
- Recaler le compteur MAT 2026 sur le dernier numéro Excel réellement émis avant bascule club
- Confirmer le compte Sage 707000 sur le plan du club avant le premier import matériel
- Smoke staging après merge
