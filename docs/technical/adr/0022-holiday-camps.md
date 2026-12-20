# ADR-0022: Stages vacances (créneaux datés, inscriptions, pointage)

## Statut

Accepté — 2026-03-16

## Contexte

Le club organise des stages pendant les vacances. Les participants peuvent être
adhérents saisonniers ou extérieurs. Chaque stage regroupe des créneaux **datés**
(pas les créneaux récurrents d’entraînement d’ADR-0006). Le secrétariat paramètre
les créneaux et saisit les inscrits ; les coachs pointent les présences.

ADR-0012 exclut d’étendre `clubRegistrations.payment` pour les stages. ADR-0006
couvre uniquement le pointage d’entraînement sur le catalogue d’adhésion.

## Décision

1. **Domaine isolé `camps`** : collections `campStages`, `campSessions`,
   `campEnrollments`, `campAttendanceMarks` ; API `/api/club/camps/*` ; UI
   `/club/stages/*`. Accès client Firestore refusé (Admin SDK uniquement).

2. **Créneaux** : documents `campSessions` rattachés à un `stageId`, avec
   `date` (YYYY-MM-DD), `startMinutes`, `endMinutes`, `label?`, `sortOrder`.
   Fuseau `Europe/Paris`. Pas de capacité / liste d’attente en v1.

3. **Inscriptions** : `campEnrollments` avec `kind` `member` | `external`,
   snapshot civilité (`firstName`, `lastName`, `birthDate`, `phone`, `email`),
   `sessionIds[]`. Défaut = tous les créneaux du stage ; option explicite
   « créneaux au choix ». Contrôles de surface alignés sur l’adhésion
   (téléphone FR, nom normalisé, date ISO, e-mail). Pas de dossier
   `clubRegistrations` pour un extérieur.

4. **Pointage** : un mark par `(sessionId, enrollmentId)`, id déterministe
   `{sessionId}__{enrollmentId}`. Dépointage = suppression. Geste opt-in
   « Présent ».

5. **Rôles**
   - CRUD stage / créneaux : `ADMIN`, `SECRETARY`
   - Inscriptions (créer / modifier / désinscrire) : `ADMIN`, `SECRETARY`,
     `COACH` — même dialog ; raccourci « Ajouter un participant » sur le
     pointage (créneau courant pré-coché, multi-créneaux possible)
   - Lecture stages + inscrits + pointages : + `ASSISTANT_SECRETARY`,
     `BOARD_MEMBER`
   - Pointage (écriture) : `ADMIN`, `SECRETARY`, `COACH`
   - Notification : à chaque **création** d’inscription, e-mail (charte SQY
     Ping) aux comptes Firebase aux rôles `ADMIN` et `SECRETARY` (adresses
     Auth résolues dynamiquement, pas d’adresse en dur), **sauf l’auteur**
     de la saisie (même règle que les demandes d’adhésion)

6. **Créneaux post-inscription** : hors parcours nominal ; pas de propagation
   automatique des nouveaux créneaux aux inscrits.

7. **Paiement / ledger** : hors v1 (extension future `kind: camp` ADR-0012).

## Conséquences

### Positives
- Frontière claire adhésion / entraînement / stages.
- Coachs inscrivent pendant le stage (même UX que le secrétariat) sans
  pouvoir modifier le paramétrage stage/créneaux.
- Pointage idempotent multi-tablettes ; notification admin à chaque inscription.

### Négatives
- Deux UX de pointage à maintenir (entraînement vs stage).
- Snapshot civilité à resynchroniser manuellement si le dossier change.

### Neutres
- `ownerUid` optionnel sur enrollment membre (1er compte lié, ADR-0019).

## Alternatives considérées

### Alternative 1: réutiliser `attendanceMarks` / créneaux d’adhésion
- **Pourquoi rejetée** : créneaux récurrents weekday ≠ séances datées de stage ;
  mélange effectifs et règles métier.

### Alternative 2: sous-collection sur `clubRegistrations`
- **Pourquoi rejetée** : les extérieurs n’ont pas de dossier ; requêtes « séance
  du jour » peu naturelles.

## Références

- ADR-0006 (pointage entraînement)
- ADR-0012 (ledger / hors paiement stage)
- ADR-0019 (comptes liés)
- `.cursor/rules/80-club-platform-extension.mdc`
