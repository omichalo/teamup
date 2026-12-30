# Secrets — Cloud Agent Readiness

Inventaire (noms seulement) : [../research/SECRETS_INVENTORY.md](../research/SECRETS_INVENTORY.md).

## Règles

- Ne jamais coller les secrets Mac dans le dashboard sans inventaire et rotation.
- Cloud P0 : pas de prod, pas de `sk_live`, pas de SMTP/Discord prod.
- Cloud P1.8 : même si un secret SMTP/Discord staging était ajouté, le runtime agent reste en sink / dry-run.
- Runtime Secret pour le sensible ; Environment Variable pour URLs publiques.
- Un secret ajouté après le start d’un agent n’est pas pris en compte : relancer l’agent.
- Les captures, vidéos et PRs ne doivent contenir aucune valeur secrète.
- Recette P1.3 : Runtime Secrets `TEAMUP_RECETTE_*_PASSWORD` uniquement. Génération locale : `npm run recette:secrets` → `.env.recette.local` (gitignoré).

## Où ça vit

| Surface | Rôle |
|---------|------|
| `.env.local` | Mac uniquement, gitignoré |
| GitHub Variables | CI publique staging/prod |
| GitHub Secrets | Deploy SA, trop large aujourd’hui (P1 : scinder) |
| App Hosting / Secret Manager | staging et prod hébergés |
| Dashboard Cloud Agents | VM de développement, **environment-scoped** |

## MCP Firebase

Le MCP local n’existe pas dans le cloud. Si un MCP cloud est ajouté : identité staging, HTTP de préférence, jamais le projet prod.
