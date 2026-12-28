# Recette de préproduction — accès et boutique

## Automatisation sans données réelles

Les tests Jest couvrent les rôles, les cookies refusés (y compris révocation),
les modes boutique, les erreurs réseau et les contrôles métier Stripe simulés.
Le postbuild échoue si le middleware Node.js est absent du paquet.

Pour éprouver la pile HTTP et Firebase Auth/Firestore sur données fictives,
construire dans un environnement isolé sans fichier .env.local ni secrets réels :
```bash
export NEXT_PUBLIC_FIREBASE_PROJECT_ID=demo-teamup
export NEXT_PUBLIC_FIREBASE_API_KEY=fake-local-key
export NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=teamup-test.invalid
export NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=demo-teamup.appspot.com
export NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=123456789
export NEXT_PUBLIC_FIREBASE_APP_ID=1:123456789:web:deadbeef
export NEXT_PUBLIC_USE_FIREBASE_EMULATORS=true
export NEXT_PUBLIC_APP_URL=http://127.0.0.1:3000
npm run build
firebase emulators:exec --config firebase.recette.json --project demo-teamup --only auth,firestore 'node scripts/recette-auth-emulators.mjs'
```
Prévoir Java 21+ et Firebase CLI. Si le téléchargement de Firestore est
impossible, exécuter uniquement les contrôles Auth et webhook synthétique :
```bash
firebase emulators:exec --config firebase.recette.json --project demo-teamup --only auth 'node scripts/recette-auth-emulators.mjs --auth-only'
```
Ce mode ne valide ni Firestore, ni les modes boutique, ni les dossiers d'adhésion. N'utiliser ni import, ni export d'émulateur
partagé, ni compte de service. Le script démarre son propre serveur HTTP en
loopback et n'hérite pas des secrets de l'environnement. Les faux comptes et le
dossier d'adhésion sont supprimés à la fin ; le flag disparaît lorsque
l'émulateur vierge s'arrête. Aucun appel de paiement Stripe n'est autorisé.

## Recette sur staging après déploiement du SHA approuvé

| Contrôle | Attendu | Preuve |
|---|---|---|
| Anonyme, URL directe protégée | 307 serveur vers /login, pas de 200 avant redirection | réseau HTTP, Location |
| Joueur / coach / admin / secrétaire / trésorier | autorisations conformes aux matrices de rôles ; refus des accès interdits côté serveur/API | capture anonymisée, rôle, statut |
| Adhésion | formulaire mobile, validation, compte lié, accès dossier propriétaire et refus tiers | compte/dossier fictifs, sans envoi réel |
| Boutique ouverte | navigation mobile, catalogue, variante, panier, commande de test, aucune alerte d'aperçu au chargement | capture, total attendu/observé |
| Boutique préparation | vitrine/catalogue staff, accès public refusé, panier/commandes/paiements indisponibles, catalogue modifiable par rôle autorisé | profils fictifs et statuts HTTP |
| Boutique désactivée | accès direct et API fermés, liens masqués | navigation et statuts HTTP |
| Stripe test | vérifier au préalable clés et webhooks en mode test ; paiement test, refus, annulation, retour, double webhook, montant et état cohérents | événement/commande de test anonymisés, rapprochement |
| Régression mobile | parcours adhesion, accueil, disponibilité, boutique et panier sur viewport mobile | capture et résultat |

En staging réel, les changements de flag et la création de comptes/dossiers de
test nécessitent l'autorisation et un jeu de données dédié. Ne jamais utiliser
un compte personnel, des coordonnées réelles ou un moyen de paiement réel.
Si le mode Stripe test n'est pas prouvé, ne pas effectuer de transaction.
Un contrôle sans preuve est **à vérifier**, pas réussi. Enregistrer version,
SHA, heure, environnement, scénario, résultat et référence de preuve ; toute
anomalie bloquante ou absence de test critique empêche le GO main.
