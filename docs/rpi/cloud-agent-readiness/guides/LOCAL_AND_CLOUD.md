# Développement local et cloud

| Sujet | Mac | Cloud Agent |
|-------|-----|-------------|
| Start Next | hooks `sessionStart` / `npm run dev` | terminal `cloud-agent-dev.sh` |
| Mails / Discord | SMTP et bot live si secrets présents | sink + dry-run |
| Env | `.env.local` | secrets dashboard |
| MCP Firebase / Gmail | local | indisponible par défaut |
| Skills user `~/.cursor/skills` | oui | non |
| Checks | `check:dev` / `check` | identiques |
| PR | `staging` | `staging` |

Ne pas casser le flux Mac pour le cloud. Les scripts `scripts/cloud-agent-*.sh` ne remplacent pas `ensure-dev-server.sh` en local.
