# Request — expense-advances

## Intent

Permettre au club de verser une avance sur frais à un membre (demande membre ou création trésorier), puis d’imputer cette avance sur une ou plusieurs notes de frais. Le membre voit le net estimé dès la soumission ; le montant net est figé à la validation.

## Out of scope

- Bénéficiaire sans compte TeamUp
- Relances automatiques / date limite
- Stripe / IBAN stocké
- Ajustement manuel des montants d’allocation hors FIFO (V1)

## Constraints

- Rôles : tout compte connecté pour demander / voir ses avances ; `ADMIN` + `TREASURER` pour gérer.
- Versement et encaissement manuels (virement, chèque, espèces).
- Collection Admin SDK only.
- Idée : https://teamup.sqyping.fr/club/idees?id=1sW6nIw6KmNJxbTebEHL

## Success signal

Le trésorier peut verser une avance, la déduire à la validation d’une note, choisir de laisser le reliquat ouvert ou de le demander en retour, et l’export Sage relie avance et note.
