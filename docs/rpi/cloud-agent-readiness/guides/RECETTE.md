# Recette

## P0 Cloud Agent

- `npm run check`
- `bash scripts/cloud-agent-smoke.sh`
- Captures des pages publiques si UI
- PR + CI

## Après merge staging (humain)

Suivre `teamup-verify-flow` section staging, depuis un navigateur y compris mobile.
P0 n’automatise pas le login. P1.3 : comptes `@recette.teamup.test` + mots de passe dashboard / `.env.recette.local`. Pas de Gmail perso.

Provision staging (simulation puis `--apply`) :

```bash
npm run recette:secrets
npm run recette:provision
npm run recette:provision -- --apply
```

## Production

Hors recette agent. Release séparée.
