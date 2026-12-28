# Mise en production progressive de la boutique matériel

Le code peut être livré sans ouvrir les ventes. Aucun changement de données ou de configuration Firebase en production n'est effectué par cette PR.

## Modes

| Mode | Visiteur / adhérent | Staff catalogue (admin, secrétaire, coach) | Trésorier | Commandes / nouveau paiement |
| --- | --- | --- | --- | --- |
| disabled | Aucun accès | Aucun accès | Aucun accès | Bloqués |
| preparation | Aucun accès | Aperçu et gestion catalogue (articles, rayons, photos, partenaires) | Aperçu, sans droit de modifier le catalogue | Bloqués, y compris via API |
| open | Vitrine publique, fonctionnalités selon les droits existants | Gestion habituelle | Gestion selon les droits existants | Selon les droits existants |

Les pages, les métadonnées des fiches, les API de catalogue et de commandes
sont gardées côté serveur. Les menus, l'accueil, la fiche adhérent, le panier
et les boutons d'achat suivent le mode. Le webhook Stripe et les exports
comptables existants ne sont pas modifiés. Le stock, les remises, les
fournisseurs et les relances ne sont pas disponibles en préparation.
L’import initial (qui réinitialise du stock) et la suppression définitive
d’articles (qui supprime des lignes de stock) sont également bloqués ;
désactiver les articles obsolètes dans le catalogue à la place.

## Configuration et retour arrière

- App Hosting production : `EQUIPMENT_SHOP_DEFAULT_MODE=preparation`. Le serveur plafonne explicitement le projet Firebase de production à `preparation`, même si le document Firestore ou le défaut demande `open`. `disabled` reste possible. L’ouverture commerciale nécessite une PR dédiée qui retire ce verrou.
- App Hosting staging : `EQUIPMENT_SHOP_DEFAULT_MODE=open`.
- Pour changer dans la limite du verrou serveur, sans redéploiement, un administrateur habilité de **l'environnement concerné**
  peut créer ou actualiser dans Firestore le document `featureFlags/equipmentShop`,
  champ chaîne `mode` égal à `disabled`, `preparation` ou `open`.
  La règle Firestore de refus par défaut interdit tout accès client à cette collection.
- Document absent : valeur explicite de l'environnement. Document invalide,
  configuration absente/invalide ou lecture impossible : `disabled`.
  Aucun cache serveur du mode ; une navigation/recharge actualise l'interface.
  Les API restent gardées pour les onglets déjà ouverts. Un traitement déjà
  lancé avant un changement de mode peut terminer ; ne pas couper les webhooks.
- En cas d'incident : mettre `disabled` (ou `preparation` pour poursuivre le
  catalogue), vérifier une nouvelle session et les routes directes, contrôler
  les paiements préexistants. Ne pas supprimer les commandes ni modifier
  les configurations Stripe. Consigner le changement et l'identité de son
  auteur dans le journal opérationnel.

## Feu vert avant merge vers main

- CI staging (lint, tailles, titres, TypeScript, unitaires, build et sécurité)
  verte au SHA de la release ; vérifier/requalifier les alertes sécurité main.
- Staging : vérifier les modes avec des comptes de test et sans transaction réelle.
  Pour chaque mode vérifier menu desktop/mobile, accueil, accès direct vitrine,
  article/photo, gestion, panier, commande, liste et détail des commandes.
  En préparation, vérifier qu'un staff peut modifier un produit de test et
  qu'un adhérent/visiteur ne voit ni ne lit le catalogue.
- Essayer avec une session staff une requête directe de création de commande,
  checkout Stripe, paiement et stock en préparation : refus avant toute mutation.
  Tester authentification absente, expirée, email non vérifié, rôle non autorisé.
- Non-régression : adhésion/inscription, rôles, parcours mobile, paiement
  d'adhésion avec Stripe test, webhooks/idempotence/à rapprocher, exports
  comptables et justificatifs. Vérifier les règles Firestore et les projets
  staging/prod distincts ; aucune action réelle en production pendant la recette.
- Avant déploiement : vérifier le verrou serveur (tests automatisés) ; contrôler le
  flag de production lorsque la console est disponible. Un flag `open` ne peut
  pas ouvrir les ventes dans cette release.
  Vérifier la révision App Hosting réellement servie, puis health et smoke après
  déploiement. Conserver un plan de rollback et un responsable disponible.

## Ouverture ultérieure

Après recette boutique (catalogue, variantes, prix, stock, livraison et
Stripe test), relever la décision d'ouverture, retirer le verrou serveur via une PR
validée vers staging puis main, et seulement ensuite basculer le flag en `open`,
vérifier le catalogue et les parcours autorisés avec des comptes de test.
