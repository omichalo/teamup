# Dépannage Cloud Agent

| Symptôme | Cause probable | Action |
|----------|----------------|--------|
| Node trop ancien | `baseInstall` non joué | `bash scripts/cloud-agent-install.sh` |
| `/api/health` down | `sessionStart` absent | `bash scripts/cloud-agent-dev.sh` puis smoke |
| Mail / Discord réel depuis un agent | terminal `npm run dev` sans isolation | `cloud-agent-dev.sh` ou `TEAMUP_CLOUD_AGENT=true` |
| Start refuse le projet | secret manquant ou prod | injecter `sqyping-teamup-dev`, relancer l’agent |
| Agent part de `main` | base branch / startingRef | choisir `staging` |
| Config ignorée | `environment.json location` ≠ fichier repo | pointer le dashboard vers `.cursor/environment.json` |
| Snapshot obsolète | stale builds off | Update stale builds, seuil 0 |
| CI staging rouge | vars `*_DEV` manquantes | GitHub Variables, pas les secrets Mac |
| Émulateurs : Java 25 requis | `firebase-tools` 16+ installé | réinstaller `firebase-tools@15.38.1` (Java 21) |
| MCP Firebase absent | config Mac | ne pas copier `~/.cursor/mcp.json` ; P1 identité staging |
