#!/usr/bin/env bash
# Démarrage Cloud Agent : vérifie l'outillage. Le serveur Next est lancé via terminals.
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

for bin in node npm jq lsof curl; do
  if ! command -v "$bin" >/dev/null 2>&1; then
    echo "cloud-agent-start: binaire manquant: $bin" >&2
    exit 1
  fi
done

project_id="${NEXT_PUBLIC_FIREBASE_PROJECT_ID:-}"
if [[ -z "$project_id" ]]; then
  echo "cloud-agent-start: NEXT_PUBLIC_FIREBASE_PROJECT_ID manquant (config staging / locale requise)." >&2
  exit 1
fi
if [[ "$project_id" == "sqyping-teamup" ]]; then
  echo "cloud-agent-start: projet Firebase production interdit pour un agent de développement." >&2
  exit 1
fi

export TEAMUP_CLOUD_AGENT=true
export TEAMUP_MAIL_MODE="${TEAMUP_MAIL_MODE:-sink}"
export TEAMUP_DISCORD_MODE="${TEAMUP_DISCORD_MODE:-dry-run}"

echo "cloud-agent-start: node $(node -v) projet ${project_id} prêt (mail sink, Discord dry-run)"
