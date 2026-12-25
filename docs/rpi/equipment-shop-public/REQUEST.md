# Request — equipment-shop-public

## Intent

Ouvrir la boutique matériel TeamUp à la consultation, sans exiger de compte :

- tout le monde parcourt le catalogue, voit le tarif club et le prix public, et remplit un panier ;
- la connexion n’est demandée qu’au moment de passer commande ;
- seuls les adhérents de la saison en cours, dossier `paid` ou `approved`, peuvent finaliser ;
- le destinataire se choisit à la finalisation, plus pendant la consultation ;
- une seule boutique, session conservée : visiteur, adhérent, parent, coach ou autre rôle spécial ;
- le menu TeamUp reste inchangé ; la boutique n’ajoute que sa navigation interne.

La boutique reste un service aux adhérents, pas une vitrine commerciale ouverte à la commande de tous.

## Out of scope

- Conseils des coachs et sélections éditoriales gérées en back-office
- Configurateur « composez votre raquette »
- Commande par un non-adhérent
- Plusieurs destinataires dans une même commande
- Changement des droits d’encaissement et de gestion
- Refonte du menu TeamUp

## Constraints

- Conserver `/club/materiel` ; commandes, gestion et finalisation restent authentifiées
- Adhérent éligible = saison active + statut `paid` ou `approved`, vérifié côté serveur sur le destinataire
- Stock public : En stock / À commander / Prestation, sans quantité exacte
- Prix public barré seulement s’il est strictement supérieur au tarif club
- Collections matériel Admin SDK only
- Idée prix barrés : https://teamup.sqyping.fr/club/idees?id=dpQViWyH5sqIwW6Ne8s9
- Idée boutique publique : https://teamup.sqyping.fr/club/idees?id=cBvcqNjM9QTdc15IBgIp
- Suite de [equipment-shop](../equipment-shop/REQUEST.md)

## Success signal

Un visiteur voit des articles et le tarif club sans compte, remplit un panier, se connecte pour commander, et seul un adhérent éligible (ou un staff qui commande pour lui) peut finaliser. Un compte connecté retrouve le même catalogue avec son menu TeamUp.
