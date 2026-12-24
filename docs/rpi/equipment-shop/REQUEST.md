# Request — equipment-shop

## Intent

Remplacer le classeur Excel de commande de matériel par une boutique TeamUp et un back-office :

- un adhérent parcourt le catalogue club, choisit une variante, commande et suit sa commande ;
- un coach, un admin ou le secrétariat peut commander à la place d’un adhérent ;
- le club gère le stock des achats groupés RG Sport ;
- le paiement est hybride : Stripe tout de suite, ou plus tard (Stripe, chèque, espèces).

## Out of scope

- Import massif du catalogue public RG Sport (~2 000 fiches)
- Commande automatique sur le site fournisseur
- Multi-stocks par gymnase (le stock club reste unique ; le site de retrait est choisi à la commande)
- Historique des ~275 factures Excel
- Fusion du maillot d’adhésion dans la boutique

## Constraints

- Domaine isolé, sans étendre `clubRegistrations.payment` (ADR-0012)
- Collections Admin SDK only
- Stripe Checkout, état payé depuis le webhook
- Idée : https://teamup.sqyping.fr/club/idees?id=HYryYsXiPiNeFc0M2yyv

## Success signal

Un adhérent commande depuis la vitrine, le staff prépare (stock ou achat RG Sport), une facture MAT est émise, et le règlement carte / chèque / espèces est tracé.
