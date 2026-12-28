# Dépannage Cloud Agent

| Symptôme | Cause probable | Action |
|----------|----------------|--------|
| Node trop ancien | `baseInstall` non joué | `bash scripts/cloud-agent-install.sh` |
| `/api/health` down | `sessionStart` absent | `npm run dev` puis smoke |
| Start refuse le projet | secret manquant ou prod | injecter `sqyping-teamup-dev`, relancer l’agent |
| Agent part de `main` | base branch / startingRef | choisir `staging` |
| Config ignorée | `environment.json location` ≠ fichier repo | pointer le dashboard vers `.cursor/environment.json` |
| Snapshot obsolète | stale builds off | Update stale builds, seuil 0 |
| CI staging rouge | vars `*_DEV` manquantes | GitHub Variables, pas les secrets Mac |
| MCP Firebase absent | config Mac | ne pas copier `~/.cursor/mcp.json` ; P1 identité staging |
