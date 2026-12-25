# Implement — equipment-shop-public

## Progress

| Phase | Status | Notes / PR |
|-------|--------|------------|
| 0 Prix barrés | done | Prix public barré si supérieur ; économie fiche + panier ; smoke localhost OK |
| 1 Catalogue public | done | Vitrine/fiche/panier sans compte ; APIs `/api/shop/equipment/*` ; stock vitrine sans quantité ; coach voit Gestion ; smoke localhost OK |
| 2 Panier autonome | done | Panier unique `teamup-equipment-cart:shop` ; migration des clés `self` / `member:*` ; sélecteur destinataire hors catalogue et fiche ; conservé sur le panier jusqu’au lot 3 ; smoke localhost OK |
| 3 Finalisation adhérent | done | Page `/club/materiel/commande` authentifiée ; panier sans paiement ; POST `/orders` 401 anonyme ; éligibilité saison + `paid`/`approved` ; parent/coach choisissent le destinataire à la finalisation ; smoke localhost OK |
| 4 Apparence et mobile | done | 390 px : première carte, nom et tarif club visibles ; Sélection sous le visuel ; chips en défilement horizontal ; menu TeamUp intact ; smoke 768 / desktop / fiche / panier / commande OK |
| 5 Finition, docs, staging | done | Titres boutique (fiche = nom d’article) ; squelettes alignés mobile ; ADR-0023 à jour ; staff pour soi conserve le paiement carte ; tests + `check` OK ; smoke localhost anonyme / adhérent OK ; staging après merge |

## Deviations from plan

- Staging smoke : pending jusqu’au merge de la PR vers `staging`.

## Follow-ups

- Passe visuelle vitrine (hors lots 0–5) : hero photo, rayons en tuiles, La sélection, cartes plus photo, ajout rapide `+`. Menu TeamUp, tarif club et parcours métier inchangés.
- Mur vitrine : tuiles teintées, photos recadrées sur le produit, placeholders neutres, `+` discret, sélection en rail.
- Rail sélection : barre masquée, débord de tuile, prix lisibles ; tuiles un peu plus contrastées.
- Zone prix : tarif collé au nom, statut plus discret, cartes catalogue plus compactes pour garder nom et prix sous la photo.
- Nom produit : plus grand et plus gras que le tarif, pour mener la légende de la tuile.
- Héros : ombre plus courte et écart rétabli avant les tuiles de rayons.
- Aperçus de rayons : photo entière, sans le zoom du mur produit qui coupait le bas des tuiles.
- Rayons : grille visible en entier, sans tuile coupée sur le bord de l’écran.
- Ajout rapide : confirmation sur la carte, quantité déjà au panier, bouton `Choisir` dès qu’il y a plusieurs versions.
- Idées : prix barrés https://teamup.sqyping.fr/club/idees?id=dpQViWyH5sqIwW6Ne8s9 ; boutique publique https://teamup.sqyping.fr/club/idees?id=cBvcqNjM9QTdc15IBgIp
- Smoke staging après chaque merge
- Le middleware local (Turbopack) et le curl staging sans cookie renvoient encore 200 sur les pages `/club/*` : la redirection visiteur vers la connexion est aujourd’hui faite par `AuthGuard`. À recoller dès que le middleware redevient effectif ; les pages boutique publiques n’utilisent plus `AuthGuard`.
