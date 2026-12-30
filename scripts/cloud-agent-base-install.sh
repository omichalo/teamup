#!/usr/bin/env bash
# Outils système durables pour les Cloud Agents TeamUp (Ubuntu).
# Idempotent : peut tourner sur un disque déjà préparé.
set -euo pipefail

need_node_22_12() {
  if ! command -v node >/dev/null 2>&1; then
    return 0
  fi
  node -e '
    const [maj, min] = process.versions.node.split(".").map(Number);
    process.exit(maj > 22 || (maj === 22 && min >= 12) ? 1 : 0);
  '
}

export DEBIAN_FRONTEND=noninteractive
sudo apt-get update
sudo apt-get install -y --no-install-recommends \
  ca-certificates \
  curl \
  git \
  jq \
  lsof \
  openjdk-21-jre-headless \
  unzip

if need_node_22_12; then
  curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
  sudo apt-get install -y nodejs
fi

node -e '
  const [maj, min] = process.versions.node.split(".").map(Number);
  if (!(maj > 22 || (maj === 22 && min >= 12))) {
    console.error("Node >= 22.12.0 requis, trouvé", process.versions.node);
    process.exit(1);
  }
'

# firebase-tools 16+ exige Java 25. Pin 15.38.1 tant que l’image reste en Java 21.
firebase_version="$(firebase --version 2>/dev/null || true)"
if [[ "$firebase_version" != "15.38.1" ]]; then
  sudo npm install -g firebase-tools@15.38.1
fi

java_major="$(java -version 2>&1 | awk -F[\".] '/version/ {print $2; exit}')"
if [[ -z "$java_major" || "$java_major" -lt 21 ]]; then
  echo "cloud-agent-base-install: Java >= 21 requis pour les émulateurs Firebase, trouvé ${java_major:-absent}" >&2
  exit 1
fi

echo "cloud-agent-base-install: node $(node -v) npm $(npm -v) java $(java -version 2>&1 | head -n1)"
