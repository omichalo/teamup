#!/usr/bin/env bash
# afterFileEdit — fail-open quality nudge. Never blocks the agent.
set +e
input="$(cat || true)"

# Best-effort: if a .ts/.tsx path appears and prettier exists, format silently.
file_path="$(printf '%s' "$input" | sed -n 's/.*"path"[[:space:]]*:[[:space:]]*"\([^"]*\)".*/\1/p' | head -n1)"
if [[ -n "${file_path}" && "${file_path}" =~ \.(ts|tsx|js|jsx|json|css|md)$ ]]; then
  if command -v npx >/dev/null 2>&1 && [[ -f package.json ]]; then
    npx --no-install prettier --write --log-level silent "${file_path}" 2>/dev/null || true
  fi
fi

exit 0
