#!/usr/bin/env bash
# Smoke P0 Cloud Agent : health + pages publiques, sans login staging live.
set -euo pipefail

BASE_URL="${TEAMUP_SMOKE_BASE_URL:-http://localhost:3000}"
ATTEMPTS="${TEAMUP_SMOKE_ATTEMPTS:-30}"

wait_for_health() {
  local i
  for ((i = 1; i <= ATTEMPTS; i++)); do
    if curl -sfS "${BASE_URL}/api/health" | jq -e '.ok == true' >/dev/null 2>&1; then
      return 0
    fi
    sleep 2
  done
  echo "cloud-agent-smoke: /api/health indisponible sur ${BASE_URL}" >&2
  return 1
}

wait_for_health
curl -sfS -o /dev/null -w "%{http_code}" "${BASE_URL}/" | grep -Eq '200|307|308'
curl -sfS -o /dev/null "${BASE_URL}/login"

echo "cloud-agent-smoke: health + pages publiques OK (${BASE_URL})"
