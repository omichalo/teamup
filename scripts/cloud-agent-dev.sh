#!/usr/bin/env bash
# Serveur Next Cloud Agent : mails et Discord isolés par défaut.
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

export TEAMUP_CLOUD_AGENT=true
export TEAMUP_MAIL_MODE="${TEAMUP_MAIL_MODE:-sink}"
export TEAMUP_DISCORD_MODE="${TEAMUP_DISCORD_MODE:-dry-run}"

if [[ "${TEAMUP_MAIL_MODE}" == "live" ]]; then
  echo "cloud-agent-dev: TEAMUP_MAIL_MODE=live interdit pour un Cloud Agent" >&2
  exit 1
fi
if [[ "${TEAMUP_DISCORD_MODE}" == "live" ]]; then
  echo "cloud-agent-dev: TEAMUP_DISCORD_MODE=live interdit pour un Cloud Agent" >&2
  exit 1
fi

exec npm run dev
