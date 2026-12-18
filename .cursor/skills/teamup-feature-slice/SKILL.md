---
name: teamup-feature-slice
description: >-
  Livrer une feature verticale sur TeamUp (Next.js, Firebase, API routes) : garde-fous
  sécurité, Firestore, extraction UI, sans refactor obligatoire des écrans existants.
  À utiliser pour adhésions, présences, tarifs, paiements, ou toute nouvelle route API / collection.
---

# Livraison d’une feature verticale (TeamUp)

## Quand utiliser ce skill

- Nouvelle route sous `src/app/api/**`, nouvelle page sous `src/app/`, nouvelle collection Firestore, flux métier club (adhésion, présence, paiement, admin).
- Refactor optionnel des gros conteneurs existants **non requis** pour livrer ; préférer **extract alongside** (voir `.cursor/rules/80-club-platform-extension.mdc`).

## Checklist technique (ordre recommandé)

1. **Périmètre** : une slice livrable (ex. workflow sans paiement, puis paiement), pas une « grosse » PR multi-domaines sans découpe.
2. **API** : `runtime = "nodejs"` si Firebase Admin, crypto, Node ; mutations cookie → `validateOrigin` ; données sensibles → `jsonNoStore` / helpers cache ; rate limit sur surfaces sensibles ; validation Zod des entrées ; codes HTTP cohérents.
3. **Rôles** : `AuthGuard` côté page aligné avec `hasAnyRole` / admin-only sur les routes concernées.
4. **Firestore** : nouvelle collection → mettre à jour `firestore.rules` + index si requêtes composées ; principe du moindre privilège.
5. **Paiement / webhook** : signature, idempotence, pas de secrets en logs ; état métier dérivé des événements fiables.
6. **UI** : composants petits + primitives (`components/ui/` ou domaine). Plafonds **universels** sur tout `src/` : `npm run check:file-sizes`, règle `21-react-component-size.mdc` (pages ≤ 250, composants ≤ 400, etc.). Ne pas grossir les fichiers de `scripts/legacy-oversized-files.json`.
7. **Microcopy** : titres / sous-titres / empty states pour l’utilisateur métier — pas de résidus de débat ou de « où se trouve X » (skill `teamup-ux-copy`, règle `20-ui-and-state.mdc`).
8. **Modernité UI** : dès le premier livrable visible, appliquer `22-ui-modernity.mdc` (primitives, charte SQY Ping, responsive). Passe polish : skill `teamup-ui-modernity`.
8. **Qualité** : `npm run check:dev` en boucle (lint + `check:file-sizes` + type-check) ; avant push `npm run check` ; pas de `TODO` dans le code (CI).
9. **Tests** : ajouter ou adapter des tests Jest sur la règle métier ou handler la plus risquée si la suite du projet couvre ce périmètre.

## Documents de référence du repo

- Gates locaux et CI : `docs/QUALITY_GATES.md`
- Sécurité API et exceptions CSRF : `docs/SECURITY.md`
- Plan technique et backlog qualité : `docs/technical/AUDIT_NEXTJS_REACT_ACTION_PLAN.md`

## Sortie attendue

- PR sur branche `feature/*` ou `fix/*`, commits Conventional Commits, description qui résume périmètre et risques (Firestore, rôles, paiement).
