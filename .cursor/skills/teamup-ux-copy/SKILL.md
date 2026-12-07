---
name: teamup-ux-copy
description: >-
  Rédiger et réviser les textes UI TeamUp (titres, sous-titres, empty states,
  helpers, toasts) : copy orienté utilisateur métier, sans résidus de débat
  technique ni de conversation agent. À utiliser dès qu’on écrit ou corrige
  un libellé visible, un PageHeader, une alerte vide, ou après un audit UX.
---

# Microcopy produit TeamUp

## Quand appliquer

- Nouveau `PageHeader` / `subtitle` / empty state / helperText / bouton primaire
- Audit UX ou polish après une itération technique (filtres, rôles, exports…)
- Revue d’un écran où le texte « explique l’architecture » plutôt que le job

## Principe

L’utilisateur lit **ce qu’il peut faire maintenant**, pas l’historique de conception.

## Checklist avant de figer un libellé

1. **Job** : quelle action concrète (valider, déclarer, exporter…) ?
2. **Audience** : rôle métier (trésorier, secrétaire…), pas développeur.
3. **Une idée** : une phrase courte ; pas deux sujets (workflow + renvoi d’écran).
4. **Zéro meta** : pas de « par défaut », « on a choisi », « comme discuté », « se trouve sur… » sauf CTA explicite vers cet autre écran.
5. **Cohérence** : même ton que les pages proches du domaine (regarder 1–2 `subtitle` existants).

## Anti-exemples → exemples

| À éviter | Préférer |
|----------|----------|
| Par défaut : notes à valider ou à marquer remboursées. L’export Sage est sur Export comptable. | Validez les demandes, puis marquez les remboursements effectués. |
| Tous (hors brouillons tiers) | Toutes (historique) — ou retirer l’option |
| Validées + remboursées | Validées — à rembourser / Remboursées (séparés) |
| Filtres repliés pour gagner de la place | (ne pas le dire dans l’UI ; le comportement suffit) |

## Emplacements typiques

- `PageHeader` `title` / `subtitle` / `eyebrow`
- `Alert` empty / info
- Labels de filtres et options de `Select`
- Toasts et messages d’erreur utilisateur (déjà : utiles, sans stack)

## Lien règles projet

Complète `.cursor/rules/20-ui-and-state.mdc` (section Microcopy). Ne pas diluer ici la checklist API/Firestore : voir `teamup-feature-slice`.
