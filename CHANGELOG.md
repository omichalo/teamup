# Changelog TeamUp

Toutes les releases production notables sont documentées ici.

Le format suit [Keep a Changelog](https://keepachangelog.com/fr/1.1.0/).
Le versionnage suit [SemVer](https://semver.org/lang/fr/) : `MAJEUR.MINEUR.CORRECTIF`.

- **MINEUR** : au moins une nouveauté métier
- **CORRECTIF** : uniquement des corrections, sans nouvelle capacité
- **MAJEUR** : rupture volontaire (parcours, données, rôles) — rare, à valider explicitement

La version courante est aussi celle de `package.json` et de `GET /api/health`.

## [Unreleased]

## [0.2.2] - 2026-12-22

### À savoir
- Pas de changement visible dans les écrans du club.
- Les prochaines mises en production incluront un point sur les mises à jour de sécurité, sans les appliquer toutes seules.

## [0.2.1] - 2026-12-21

### Corrections
- Les dossiers d’inscription ne sont plus lisibles ni modifiables directement depuis le navigateur : tout passe par TeamUp.
- Un compte joueur ne peut plus consulter la liste des fiches joueurs.
- À l’inscription, une licence déjà utilisée affiche un message sans nommer les autres dossiers. Le secrétariat continue de voir le détail pour traiter le conflit.
- Mot de passe oublié et renvoi de l’e-mail de vérification : le message reste le même, que le compte existe ou non.
- Les notifications de paiement et Discord refusent les envois trop anciens ou rejoués.

### À savoir
- L’aperçu PDF des justificatifs de notes de frais reste disponible.
- Les règles Firestore de production se déploient automatiquement au passage en production.
- Aucun réglage à changer dans Discord.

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
