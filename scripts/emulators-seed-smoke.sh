#!/bin/bash
# Démarre les émulateurs, seed les comptes synthétiques, vérifie un login Auth.

set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

PROJECT_ID="${NEXT_PUBLIC_FIREBASE_PROJECT_ID:-sqyping-teamup-dev}"
PASSWORD="${TEAMUP_EMULATOR_SEED_PASSWORD:-Emulator-TeamUp-1!}"

if [[ "$PROJECT_ID" == "sqyping-teamup" ]]; then
  echo "emulators-seed-smoke: projet production interdit" >&2
  exit 1
fi

echo "Building Firebase functions..."
(cd functions && npm run build)

echo "Starting Firebase emulators..."
firebase emulators:start --only auth,firestore,storage,functions &
EMULATORS_PID=$!
cleanup() {
  kill "$EMULATORS_PID" 2>/dev/null || true
  wait "$EMULATORS_PID" 2>/dev/null || true
}
trap cleanup EXIT

sleep 2
if ! kill -0 "$EMULATORS_PID" 2>/dev/null; then
  echo "Emulators exited immediately (Java >= 21 requis)" >&2
  exit 1
fi

for i in {1..30}; do
  if curl -s http://127.0.0.1:4000 >/dev/null 2>&1; then
    break
  fi
  if [ "$i" -eq 30 ]; then
    echo "Emulators failed to start within 30 seconds" >&2
    exit 1
  fi
  sleep 1
done

export FIREBASE_AUTH_EMULATOR_HOST=127.0.0.1:9099
export FIRESTORE_EMULATOR_HOST=127.0.0.1:8080
export FIREBASE_STORAGE_EMULATOR_HOST=127.0.0.1:9199
export NEXT_PUBLIC_FIREBASE_PROJECT_ID="$PROJECT_ID"

npx tsx scripts/seed-firebase-emulators.ts

SIGNIN_BODY=$(curl -sS \
  "http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=emulator" \
  -H "Content-Type: application/json" \
  -d "{\"email\":\"admin@emulator.teamup.test\",\"password\":\"${PASSWORD}\",\"returnSecureToken\":true}")

echo "$SIGNIN_BODY" | grep -q '"localId":"emu-admin"'
echo "$SIGNIN_BODY" | grep -q '"registered":true'

PROFILE=$(curl -sS \
  "http://127.0.0.1:8080/v1/projects/${PROJECT_ID}/databases/(default)/documents/users/emu-admin" \
  -H "Authorization: Bearer owner")
echo "$PROFILE" | grep -q 'admin@emulator.teamup.test'
echo "$PROFILE" | grep -q '"stringValue": "admin"'

SHOP_FLAG=$(curl -sS \
  "http://127.0.0.1:8080/v1/projects/${PROJECT_ID}/databases/(default)/documents/featureFlags/equipmentShop" \
  -H "Authorization: Bearer owner")
echo "$SHOP_FLAG" | grep -q '"stringValue": "open"'

PRODUCT=$(curl -sS \
  "http://127.0.0.1:8080/v1/projects/${PROJECT_ID}/databases/(default)/documents/equipmentProducts/emu-balle-club" \
  -H "Authorization: Bearer owner")
echo "$PRODUCT" | grep -q 'Balle Émulateur'

echo "Emulators seed smoke completed successfully"
