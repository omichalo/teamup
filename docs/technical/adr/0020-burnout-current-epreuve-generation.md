# ADR-0020: Brûlage limité à la génération d’épreuve FFTT courante

## Statut

Accepté — 2026-12-02

## Contexte

Les IDs d’épreuve FFTT changent chaque saison (France 15954/15955 → 18368/18369,
Paris 15980 → 18394). La classification `KNOWN_*_EPREUVE_IDS` doit garder les
anciennes saisons pour reconnaître les docs historiques, mais le **calcul de
brûlage** écrit sur `seasons/{seasonLabel}/championshipPlayers` ne doit compter
que la génération courante.

Sans filtre, un payload FFTT multi-saison (ou des matchs N-1 restés sous un
`teamId` réutilisé `${idEquipe}_${phase}`) pollue aller/retour et les chips UI.
Le miroir `players` conserve aussi d’anciens champs saisonniers ; un fallback
roster API qui renvoyait ce miroir affichait le brûlage N-1.

## Décision

1. **Filtre génération** (`filterToCurrentEpreuveGeneration`) : par type
   France/Paris, conserver les `idEpreuve` proches du max du batch
   (`EPREUVE_GENERATION_ID_PROXIMITY`), avant partition brûlage et avant sync
   équipes trackées.
2. **Source de vérité brûlage** : roster saisonné uniquement. En cas d’échec du
   chargement roster, strip des stats saisonnières du miroir `players` (jamais
   réutiliser N-1).
3. **Hygiène `teamId`** : `teamId = idEquipe_phase` reste sans préfixe saison
   (coût de migration élevé). Compensation : à chaque sync matchs, dé-lister les
   ids absents du payload **et** supprimer les matchs dont `idEpreuve` n’est pas
   de la même génération que l’équipe. Script one-shot
   `scripts/purge-stale-burnout-season-data.ts` pour le miroir `players` et les
   fuites déjà présentes.
4. **Phases** : aller/retour restent portés par le suffixe `teamId` et
   `match.phase` ; le filtre génération empêche un retour N-1 de remplir le
   champ `retour` du roster saison courante.

## Conséquences

### Positives

- Brûlage aligné sur la saison FFTT courante même si d’anciens IDs restent
  « connus ».
- UI compositions / joueurs ne réaffiche plus un brûlage N-1 si le roster échoue.
- Paris et France ne se mélangent plus via des matchs d’une autre génération
  sous le même `teamId`.

### Négatives

- Il faut mettre à jour les IDs courants dans `epreuve-utils` à chaque saison
  (déjà requis pour la classification).
- La purge physique des docs `teams` N-1 unlistés reste optionnelle.

### Neutres

- Le marqueur doc Paris `_15980` pour disponibilités/compositions est inchangé
  (ADR-0008 / `getIdEpreuve`).

## Références

- [`src/lib/shared/epreuve-generation.ts`](../../../src/lib/shared/epreuve-generation.ts)
- [`src/lib/shared/team-matches-burnout-partition.ts`](../../../src/lib/shared/team-matches-burnout-partition.ts)
- [`src/lib/championship/load-merged-players.ts`](../../../src/lib/championship/load-merged-players.ts)
- [`docs/technical/adr/0008-season-championship-roster.md`](./0008-season-championship-roster.md)
- `scripts/purge-stale-burnout-season-data.ts`
