# Développement local et cloud

| Sujet | Mac | Cloud Agent |
|-------|-----|-------------|
| Start Next | hooks `sessionStart` / `npm run dev` | terminal `environment.json` |
| Env | `.env.local` | secrets dashboard |
| MCP Firebase / Gmail | local | indisponible par défaut |
| Skills user `~/.cursor/skills` | oui | non |
| Checks | `check:dev` / `check` | identiques |
| PR | `staging` | `staging` |

Ne pas casser le flux Mac pour le cloud. Les scripts `scripts/cloud-agent-*.sh` ne remplacent pas `ensure-dev-server.sh` en local.
