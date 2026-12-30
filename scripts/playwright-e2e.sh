#!/usr/bin/env bash
# Playwright contre émulateurs + seed synthétique. Refuse la prod.
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

PORT="${PLAYWRIGHT_PORT:-3010}"
BASE_URL="http://127.0.0.1:${PORT}"

PROJECT_ID="$(
  node -e '
    require("dotenv").config({ path: ".env.local", quiet: true });
    const id = (process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || "sqyping-teamup-dev").trim();
    process.stdout.write(id);
  '
)"
if [[ "$PROJECT_ID" == "sqyping-teamup" ]]; then
  echo "playwright-e2e: projet production interdit" >&2
  exit 1
fi

if lsof -iTCP:"$PORT" -sTCP:LISTEN >/dev/null 2>&1; then
  echo "playwright-e2e: le port ${PORT} est déjà utilisé" >&2
  exit 1
fi

echo "Building Firebase functions..."
(cd functions && npm run build)

npx playwright install chromium

echo "Starting Firebase emulators..."
firebase emulators:start --only auth,firestore,storage,functions &
EMULATORS_PID=$!
NEXT_PID=""
cleanup() {
  if [[ -n "$NEXT_PID" ]]; then
    kill "$NEXT_PID" 2>/dev/null || true
    wait "$NEXT_PID" 2>/dev/null || true
  fi
  kill "$EMULATORS_PID" 2>/dev/null || true
  wait "$EMULATORS_PID" 2>/dev/null || true
}
trap cleanup EXIT

for i in {1..40}; do
  if curl -s http://127.0.0.1:4000 >/dev/null 2>&1 \
    && curl -s http://127.0.0.1:9099 >/dev/null 2>&1 \
    && curl -s http://127.0.0.1:8080 >/dev/null 2>&1; then
    break
  fi
  if [ "$i" -eq 40 ]; then
    echo "playwright-e2e: émulateurs indisponibles" >&2
    exit 1
  fi
  sleep 1
done

export FIREBASE_AUTH_EMULATOR_HOST=127.0.0.1:9099
export FIRESTORE_EMULATOR_HOST=127.0.0.1:8080
export FIREBASE_STORAGE_EMULATOR_HOST=127.0.0.1:9199
export NEXT_PUBLIC_USE_FIREBASE_EMULATORS=true
export NEXT_PUBLIC_FIREBASE_PROJECT_ID="$PROJECT_ID"
export NEXT_PUBLIC_APP_URL="$BASE_URL"
export APP_URL="$BASE_URL"
export PLAYWRIGHT_BASE_URL="$BASE_URL"
export TEAMUP_MAIL_MODE=sink
export TEAMUP_DISCORD_MODE=dry-run
export TEAMUP_MAIL_SINK_DIR="${TEAMUP_MAIL_SINK_DIR:-/tmp/teamup-mail-sink}"
export CSRF_SECRET="${CSRF_SECRET:-[REDACTED]}"

npx tsx scripts/seed-firebase-emulators.ts

echo "Starting Next.js on ${PORT}..."
npx next dev -p "$PORT" >/tmp/teamup-playwright-next.log 2>&1 &
NEXT_PID=$!

for i in {1..60}; do
  if curl -sS "${BASE_URL}/api/health" >/dev/null 2>&1; then
    break
  fi
  if [ "$i" -eq 60 ]; then
    echo "playwright-e2e: Next.js n’a pas démarré" >&2
    tail -n 40 /tmp/teamup-playwright-next.log >&2 || true
    exit 1
  fi
  sleep 1
done

npx playwright test "$@"
echo "Playwright e2e completed successfully"
