#!/usr/bin/env bash
# Tests des règles Firestore / Storage contre les émulateurs, projet demo uniquement.
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

if [[ "${NEXT_PUBLIC_FIREBASE_PROJECT_ID:-}" == "sqyping-teamup" ]]; then
  echo "test-firebase-rules: projet production interdit" >&2
  exit 1
fi

firebase emulators:exec \
  --only firestore,storage \
  --project demo-teamup \
  "npx tsx --test tests/rules/firestore.rules.test.ts tests/rules/storage.rules.test.ts"
