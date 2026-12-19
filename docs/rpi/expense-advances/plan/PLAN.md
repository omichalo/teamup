# Plan — expense-advances

## Phases (vertical slices)

### Phase 1 — Avances (API + UI)

- Acceptance: un membre demande une avance ; le trésorier valide, verse, et voit le solde.
- Files likely touched: `src/lib/expenses/advances/`, `src/app/api/club/expenses/advances/`, pages notes de frais

### Phase 2 — Imputation sur la note

- Acceptance: aperçu à la soumission ; validation FIFO ; remboursement du net ; reliquat `keep_open` ou `due`.
- Files likely touched: approve / mark-reimbursed, formulaire note, dialog gestion

### Phase 3 — Export, mails, audit

- Acceptance: CSV Sage inclut versement, imputation et retour de reliquat.
- Files likely touched: `export-sage.ts`, emails, audit-logger

## Open questions

- Compte Sage `467400` à confirmer avec le trésorier avant prod.
