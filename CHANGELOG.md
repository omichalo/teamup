# Changelog TeamUp

Toutes les releases production notables sont documentées ici.

Le format suit [Keep a Changelog](https://keepachangelog.com/fr/1.1.0/).
Le versionnage suit [SemVer](https://semver.org/lang/fr/) : `MAJEUR.MINEUR.CORRECTIF`.

- **MINEUR** : au moins une nouveauté métier
- **CORRECTIF** : uniquement des corrections, sans nouvelle capacité
- **MAJEUR** : rupture volontaire (parcours, données, rôles) — rare, à valider explicitement

La version courante est aussi celle de `package.json` et de `GET /api/health`.

## [Unreleased]

## [0.2.0] - 2026-12-21

### Nouveautés
- Convocations Discord des matchs à l’extérieur : le message indique l’adresse du gymnase adverse et un lien d’itinéraire. Ce lien ouvre une page TeamUp où chacun choisit Plans, Waze, Google Maps, OpenStreetMap, l’application GPS du téléphone, ou copie l’adresse.

### À savoir
- L’adresse vient de la fiche du club adverse auprès de la FFTT (lieu habituel du club).
- La page d’itinéraire s’ouvre sans connexion, pour pouvoir l’utiliser depuis Discord sur téléphone.
- Aucune règle Firestore à déployer pour ce lot.

## [0.1.1] - 2026-12-20

### Corrections
- Stages : la personne qui inscrit un participant ne reçoit plus le mail de notification de sa propre saisie. Les autres comptes admin et secrétaire restent informés.

### À savoir
- `GET /api/health` indique désormais la version de TeamUp en ligne.

## [0.1.0] - 2026-12-20

Point de départ du versionnage formel. La production déjà en ligne avant cette date n’a pas de notes versionnées.
