#!/usr/bin/env bash
# Bootstrap dépôt pour Cloud Agents : dépendances déterministes.
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

need_tools() {
  if ! command -v node >/dev/null 2>&1; then
    return 0
  fi
  node -e '
    const [maj, min] = process.versions.node.split(".").map(Number);
    process.exit(maj > 22 || (maj === 22 && min >= 12) ? 1 : 0);
  ' && return 0
  for bin in jq lsof curl java firebase; do
    if ! command -v "$bin" >/dev/null 2>&1; then
      return 0
    fi
  done
  java_major="$(java -version 2>&1 | awk -F[\".] '/version/ {print $2; exit}')"
  if [[ -z "$java_major" || "$java_major" -lt 21 ]]; then
    return 0
  fi
  firebase_version="$(firebase --version 2>/dev/null || true)"
  if [[ "$firebase_version" != "15.38.1" ]]; then
    return 0
  fi
  return 1
}

# Incremental Builds sautent baseInstall : réinstaller si l'outillage manque.
if need_tools; then
  bash "$ROOT_DIR/scripts/cloud-agent-base-install.sh"
fi

node -e '
  const [maj, min] = process.versions.node.split(".").map(Number);
  if (!(maj > 22 || (maj === 22 && min >= 12))) {
    console.error("Node >= 22.12.0 requis, trouvé", process.versions.node);
    process.exit(1);
  }
'

npm ci
npm --prefix functions ci

npx playwright install --with-deps chromium

echo "cloud-agent-install: dépendances racine + functions + Playwright OK"
