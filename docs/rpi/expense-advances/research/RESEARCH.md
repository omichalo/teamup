# Research — expense-advances

## Existing patterns

- Notes de frais : [`src/lib/expenses/`](../../../src/lib/expenses/), ADR-0021
- Collection `expenseClaims` refusée au client ([`firestore.rules`](../../../firestore.rules))
- Export Sage NDF : [`src/lib/expenses/export-sage.ts`](../../../src/lib/expenses/export-sage.ts), compte dette `467300`

## Risks

- Imputation concurrente de la même avance sur deux notes : transaction Firestore obligatoire
- Compte Sage `467400` à confirmer sur le plan du club
- `store.ts` et `ExpenseClaimForm.tsx` proches des plafonds de taille

## Verdict

**GO**

### Why

Le module notes de frais existe déjà (workflow, rôles, export). Les avances s’ajoutent comme collection dédiée sans ouvrir Firestore au client.
