# Implement — expense-advances

## Progress

| Phase | Status | Notes / PR |
|-------|--------|------------|
| 1 | done | API + UI avances (membre et trésorier) |
| 2 | done | Aperçu soumission, imputation FIFO à la validation, net, reliquat |
| 3 | done | Export Sage, mails, audit, tests unitaires |

## Deviations from plan

- Compte Sage `467400` configurable dans le code, encore à confirmer avec le trésorier.
- Une avance créée par le trésorier reste `approved` jusqu’au versement manuel.
- Le reliquat `due` ne concerne que les avances imputées par la note ; les avances suivantes restent disponibles.
- Un reliquat `due` peut être rouvert en `paid` tant qu’il n’a pas été encaissé.

## Follow-ups

- Confirmer le compte Sage 467400
- Idée boîte à idées : `in_progress` jusqu’au rollout prod
