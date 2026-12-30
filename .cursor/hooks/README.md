# Hooks TeamUp

- `ensure-dev-server.sh` / `ensure-dev-on-stop.sh` : relance le serveur de dev.

- `after-file-edit-nudge.sh` : format Prettier best-effort, **fail-open** (ne bloque jamais l’agent).

## Cloud Agents

Les Cloud Agents managés **n’exécutent pas** `sessionStart` ni `sessionEnd`.
Le démarrage de Next en cloud passe par `.cursor/environment.json` (`terminals`: `bash scripts/cloud-agent-dev.sh`), pas par ce hook.
`afterShellExecution`, `afterFileEdit` et `stop` restent disponibles une fois l’environnement writable.
Les hooks user (`~/.cursor/hooks.json`) ne sont pas chargés dans le cloud.
