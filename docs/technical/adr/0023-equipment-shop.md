# ADR-0023: Boutique matériel, stock club et facture MAT

## Statut

Accepté — 2026-12-22

## Contexte

Le club vend du matériel aux adhérents via un classeur Excel (catalogue, commandes,
stock, factures `YYYY-MAT####`). Joffrey achète parfois en gros chez RG Sport pour
obtenir de meilleurs prix, puis doit suivre le stock. Les adhérents règlent après
coup via un lien Stripe où ils saisissaient le montant, ou par chèque / espèces.

ADR-0012 interdit d’étendre `clubRegistrations.payment` pour le matériel.

## Décision

1. **Domaine isolé `equipment`** : collections `equipmentProducts`,
   `equipmentCategories`, `equipmentStock`, `equipmentStockMovements`,
   `equipmentOrders`, `equipmentSupplierOrders`, `equipmentInvoiceCounters`,
   `equipmentReceiptCounters`, `equipmentCreditNoteCounters`. Lecture boutique
   publique `/api/shop/equipment/*` ; écriture, commandes et gestion
   `/api/club/equipment/*`. UI boutique `/club/materiel` (vitrine, fiche,
   panier) ; finalisation `/club/materiel/commande` ; suivi
   `/club/materiel/commandes` ; back-office `/club/materiel/gestion`.
   Firestore et Storage restent Admin SDK only.
2. **Catalogue club** : vitrine = sélection SQY Ping au prix club, consultable
   sans compte. Un article peut être sans partenaire (`partner: null`) ou lié
   à un partenaire du registre (`rgsport` aujourd’hui). Le lien staff porte la
   fiche partenaire, la référence commerciale et l’URL. La vitrine publique
   masque l’URL, la référence fournisseur et les chemins Storage. RG Sport
   n’est qu’un fournisseur ; le back-office peut consulter une fiche publique
   pour aider à créer un article, sans importer le catalogue public. Un
   nouveau partenaire s’ajoute au registre sans changer le modèle d’article.
   Le prix public (`publicPriceCents`) s’alimente depuis la fiche RG Sport ou
   se saisit à la main ; la boutique le barre seulement s’il est strictement
   supérieur au tarif club, et affiche alors l’économie. Le panier est unique
   dans le navigateur, indépendant du destinataire.
3. **Stock** : SKU = produit + variante. Une commande réserve le stock disponible ;
   le reliquat part en « à commander ». Le prélèvement du stock réservé sort
   les quantités réservées et avance le statut tout seul. **À retirer** et
   **Remise** attendent ce prélèvement. Une annulation après prélèvement remet le matériel en stock
   et sert d’abord les commandes encore en attente. Les entrées viennent des
   réceptions d’achat groupé ou d’un ajustement. Un lot RG Sport se crée en
   cochant les lignes, avec une quantité éventuellement plus haute pour le
   stock club.
   Le passage commandé enregistre la date et le n° RG Sport, et propose un
   mail type à copier. À la réception, seul le coché entre en stock et se
   répartit ; le manquant revient dans « à commander ». Les articles hors
   RG Sport restent une liste à part, sans lot. Le stock s’alimente aussi
   hors commande : une entrée ajoute une quantité avec un motif, un inventaire
   remplace la quantité comptée. Une entrée positive sert d’abord les
   commandes en attente. Chaque fiche porte `tracksStock` : un article suivi
   affiche En stock / À commander, sans quantité exacte sur la vitrine ;
   une prestation club n’a ni chip de stock, ni réservation, ni rattachement
   fournisseur.
   Les rayons sont administrés dans `equipmentCategories` (les six rayons
   historiques sont amorcés). Un article garde l’identifiant du rayon. Le
   profil de déclinaisons et le suivi de stock par défaut viennent du rayon,
   pas du libellé. Un rayon encore utilisé ne s’archive pas.
4. **Paiement hybride** : à la commande pour soi, Stripe Checkout au montant exact
   **ou** règlement au club par un autre moyen. Un admin, une secrétaire ou un
   coach qui commande pour un adhérent n’ouvre pas Stripe : l’adhérent paie
   depuis son espace, ou le club encaisse chèque / espèces. L’état payé carte
   vient du webhook (`metadata.kind=equipment`) ou d’une relecture serveur de la
   session Checkout stockée, jamais du seul retour navigateur.
5. **Pièces matériel** : la facture garde la série Excel `YYYY-MAT####`, distincte
   des FAC d’adhésion, suite 2026 à partir de 276. Le reçu d’encaissement est
   `YYYY-RMT####` ; l’avoir après annulation d’une facture est `YYYY-AVM####`.
   La facture est figée à l’émission (snapshot). Le paiement se prouve par le
   reçu, sans réécrire la facture. PDF joints aux e-mails de facture, reçu et
   avoir. Confirmation de commande sans numéro comptable (`EQ-…`) dès
   l’enregistrement, y compris si le règlement est la carte immédiate ; après
   paiement carte, le mail utile reste facture + reçu. Émission de facture dès paiement confirmé, ou dès
   « À retirer » si le règlement est différé. Le passage « À retirer » envoie
   un mail « prête à retirer » avec la facture ; si la commande n’est pas
   payée, le mail rappelle que la remise se fait en échange du règlement.
   Une commande peut être remise avant paiement.
   Une commande mixte passe À retirer ou Remise seulement quand plus aucune
   ligne n’attend de matériel. Une ligne déjà réservée en stock compte comme
   disponible. Au pointage de séance, une commande À retirer du même gymnase
   s’affiche sur la fiche de l’adhérent ; coach, admin et secrétaire peuvent
   marquer Matériel remis. La Gestion reste le filet si l’adhérent ne vient pas.
   La fiche adhérent liste les commandes matériel du dossier, y compris
   annulées, avec le suivi et l’état de paiement. L’adhérent et le staff qui
   ouvrent la fiche voient cette liste.
   Dans Impayés, trésorier, admin et secrétaire peuvent relancer l’adhérent
   par e-mail, avec la facture si elle est déjà émise.
6. **Rôles** : tout le monde parcourt le catalogue et remplit un panier. La
   connexion n’est demandée qu’à la finalisation. Seul un adhérent de la
   saison active, dossier `paid` ou `approved`, peut recevoir la commande.
   Hors staff, un dossier lié unique est le destinataire ; à partir de deux
   dossiers éligibles, l’acheteur choisit à la finalisation. Un compte sans
   adhésion éligible consulte et prépare un panier, sans commander. Coach,
   admin et secrétaire commandent pour soi s’ils sont adhérents, sinon pour
   un adhérent, et gèrent catalogue / stock / préparation. Un staff qui
   commande pour un autre adhérent n’ouvre pas Stripe. Trésorier, admin et
   secrétaire encaissent chèque / espèces.
7. **Site de retrait** : la commande porte un lieu physique issu de la config
   d’adhésion (commune + gymnase). Ce n’est pas un multi-stock : le stock club
   reste unique, le staff dispatche vers le site choisi.
8. **Export Sage** : les pièces MAT / RMT / AVM entrent dans le ZIP
   `/club/export-comptable`. Vente au compte `707000`, mêmes journaux et
   comptes de trésorerie que l’adhésion. Pièce compactée `2026MAT0277`
   (≤ 12 car. XImport). Filtre : années civiles du libellé de saison.

## Conséquences

### Positives
- Remplace l’Excel par un parcours adhérent et un suivi staff
- Stock des achats groupés traçable
- Montant Stripe imposé par TeamUp
- Catalogue et tarif club visibles sans compte ; commande réservée aux adhérents

### Négatives
- Lookup RG Sport fragile si le HTML change
- Photos à constituer (absentes de l’Excel) ; import RG Sport seulement si la fiche est unique

### Neutres
- Le maillot d’adhésion reste un parcours saisonnier distinct
- Historique Excel hors TeamUp en V1

## Alternatives considérées

### Alternative 1: Importer le catalogue public RG Sport
- **Description**: scraper ~2 000 fiches au tarif public
- **Pourquoi rejetée**: hors sélection club, prix non négociés, API absente

### Alternative 2: Paiement obligatoire à la commande
- **Description**: Checkout Stripe uniquement
- **Pourquoi rejetée**: le club accepte encore chèque / espèces et remet parfois avant règlement

## Références

- [ADR-0012](./0012-member-profile-and-ledger.md)
- [RPI equipment-shop](../../rpi/equipment-shop/REQUEST.md)
- [RPI equipment-shop-public](../../rpi/equipment-shop-public/REQUEST.md)
- Idée : https://teamup.sqyping.fr/club/idees?id=HYryYsXiPiNeFc0M2yyv
- Idée prix barrés : https://teamup.sqyping.fr/club/idees?id=dpQViWyH5sqIwW6Ne8s9
- Idée boutique publique : https://teamup.sqyping.fr/club/idees?id=cBvcqNjM9QTdc15IBgIp
