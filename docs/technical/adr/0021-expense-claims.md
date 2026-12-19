# ADR-0021: Notes de frais (expense claims)

## Statut

Accepté — 2026-12-03

## Contexte

SQY Ping (association sportive) doit rembourser des frais engagés par des
bénévoles / membres (transport, matériel, etc.) de façon traçable : justificatifs,
validation, suivi de remboursement et export comptable. Aucun module dédié
n’existait dans TeamUp. Stripe sert déjà aux **encaissements** d’adhésion, pas
aux sorties de trésorerie.

## Décision

1. **Bounded context isolé** : collection `expenseClaims` (Admin SDK only),
   `src/lib/expenses/`, API `/api/club/expenses/*`, UI `/club/notes-de-frais`.
2. **Rôle `treasurer`** : gestion = `ADMIN` + `TREASURER`. Le secrétariat reste
   sur les adhésions ; pas d’IBAN stocké en V1.
3. **Workflow** : `draft` → `submitted` → `approved` | `rejected` → `reimbursed`.
   Attestation sur l’honneur à la soumission. Nom civil obligatoire (snapshot +
   sync `users.displayName` si manquant). **Auto-traitement autorisé** : un seul
   validateur (trésorier) ; la compta et le commissaire aux comptes sont externes.
   Les actions sur sa propre note sont auditées avec `selfManaged: true`.
4. **Pièces** : upload image/PDF privés (proxy auth) ; chemins Storage
   `expense-receipts/**` refusés au client SDK (`storage.rules`, déployé via
   `.github/workflows/deploy-storage.yml` sur push `staging`/`main`) ;
   `storagePath` jamais exposé dans les JSON API ; PDF récap généré à la
   demande ; export Sage/CSV des notes **sur la page Export comptable**
   (`/club/export-comptable`), mêmes rôles que l’export adhésions
   (`ADMIN` + `SECRETARY`) — pas depuis la file trésorier.
5. **Mails** sur submit / approve / reject / reimbursed uniquement.
6. **Conservation** : pièces comptables ≥ 10 ans ; pas de purge auto V1.
7. **Montants TTC seuls en V1** : pas de saisie HT/TVA (asso type SQY Ping
   généralement hors récupération TVA). Le modèle conserve `amountHtCents` /
   `vatCents` (HT = TTC, TVA = 0) pour une éventuelle évolution.
8. **Édition** : brouillon et note refusée éditables par le déclarant ;
   une note soumise / validée / remboursée ne l’est plus — le retour en
   édition passe par un **refus motivé** du trésorier (ou admin). Une note
   refusée peut être **resoumise directement** (`rejected → submitted`) après
   correction ; le statut « refusée » est conservé pendant l’édition.
9. **Suppression** : seuls les **brouillons** du déclarant sont supprimables
   (pièces Storage incluses).

## Conséquences

### Positives
- Frontière claire vs paiements d’adhésion / Stripe.
- Conformité asso (justificatifs, identité, validation nominative).

### Négatives
- Nouveau rôle à propager (nav, claims Firebase, admin UI).
- RIB hors outil : process manuel pour le virement.

### Neutres
- Km, abandon de frais, CERFA et payout automatisé reportés.

## Extension — avances sur frais

Collection `expenseAdvances` (Admin SDK only). Une avance est demandée par le membre ou créée par le trésorier, versée manuellement, puis imputée **à la validation** d’une note (FIFO, 1 avance → N notes). Le net à rembourser est figé (`netPayableCents`). Reliquat : laisser ouvert ou passer en `due` (à rendre). Compte Sage proposé `467400` (à confirmer). RPI : `docs/rpi/expense-advances/`.
