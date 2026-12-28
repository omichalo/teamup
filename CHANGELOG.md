# Changelog TeamUp

Toutes les releases production notables sont documentées ici.

Le format suit [Keep a Changelog](https://keepachangelog.com/fr/1.1.0/).
Le versionnage suit [SemVer](https://semver.org/lang/fr/) : `MAJEUR.MINEUR.CORRECTIF`.

- **MINEUR** : au moins une nouveauté métier
- **CORRECTIF** : uniquement des corrections, sans nouvelle capacité
- **MAJEUR** : rupture volontaire (parcours, données, rôles) — rare, à valider explicitement

La version courante est aussi celle de `package.json` et de `GET /api/health`.

## [Unreleased]

## [0.3.0] - 2026-12-28

### Nouveautés
- Préparation de la boutique matériel : seuls l’admin et la secrétaire peuvent consulter et préparer le catalogue (articles, tarifs club, rayons, photos, partenaires). Les autres profils ne voient ni le catalogue ni la gestion. L'accès des adhérents et les ventes restent fermés en production.

### Corrections
- Paiement d'une adhésion : contrôle de la session Stripe existante avant création d'un nouveau paiement, rapprochement du paiement confirmé avec le dossier et protection contre les doublons. Une session ouverte n'est réutilisée que si le montant est encore le bon ; le retour depuis Stripe conserve la session ; le secrétariat renvoie le mail de solde même si le lien est réutilisé, et les échéances restantes sont bien annulées.
- Connexion et autorisations : les pages privées imposent une redirection serveur et une vérification de session et de rôle ; une boutique fermée répond désormais en page introuvable, sans aperçu transitoire.
- Boutique (recette uniquement pour les ventes) : panier résilient, suivi des commandes, fiabilisation des encaissements, annulations, réceptions et inventaire.

### À savoir
- Le projet Firebase de production reste plafonné au mode préparation par le serveur, y compris si le flag Firestore demande l'ouverture. Une release distincte sera nécessaire pour autoriser les ventes.
- Règles Firestore et Storage actualisées avec le lot. Les environnements de recette et de production sont séparés ; les clés Stripe live sont refusées hors production.
- L'ouverture commerciale reste soumise à une recette complémentaire, à la validation du catalogue et à une décision explicite.

## [0.2.3] - 2026-12-22

### Corrections
- Créneaux : sur téléphone, le nom du gymnase, les compteurs et les badges de remplissage s’affichent sans se chevaucher.
- Mot de passe oublié et renvoi de l’e-mail de vérification : les quotas d’envoi sont désormais partagés entre les instances de TeamUp.
- Les compositions, brûlages et messages Discord ne sont plus lisibles trop largement. Un compte joueur ne peut plus consulter la liste des fiches joueurs.
- Encaissement secrétariat : une confirmation est demandée en cas de trop-perçu.

### À savoir
- Les règles Firestore (dev puis prod) se déploient avec ce lot. Les compteurs d’e-mails expirent automatiquement.
- Mise à jour de Tailwind. Le paquet `tar` n’est plus tiré en dépendance.
- Reliquat de sécurité reporté : copies imbriquées de `minimatch`, à relire plus tard.
- Staging : journaux de debug alignés sur la production.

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
