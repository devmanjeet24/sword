#!/usr/bin/env bash
# Builds a COPY of the frontend (so your own `npm run dev` on port 3000 is never disturbed) and serves it on port 3011.
# Set E2E_REUSE_BUILD=1 to skip the (slow) rebuild when nothing changed.
set -euo pipefail
export BACKEND_URL="http://127.0.0.1:8011"
E2E="$(cd "$(dirname "$0")/.." && pwd)"
SRC="$E2E/../frontend"
DST="$E2E/.tmp/fe"
mkdir -p "$DST"
if [ "${E2E_REUSE_BUILD:-0}" != "1" ] || [ ! -d "$DST/.next" ]; then
  rsync -a --delete --exclude node_modules --exclude tests --exclude coverage --exclude vitest.config.ts --exclude .next --exclude .env.local --exclude .env "$SRC/" "$DST/"
  rm -rf "$DST/tests" "$DST/coverage" "$DST/vitest.config.ts"  # unit tests are not part of the site build (their packages are not copied)
  if [ ! -d "$DST/node_modules" ]; then cp -cR "$SRC/node_modules" "$DST/node_modules" 2>/dev/null || cp -R "$SRC/node_modules" "$DST/node_modules"; fi
  cd "$DST"
  rm -rf .next
  npx next build >"$E2E/.tmp/fe-build.log" 2>&1 || { tail -40 "$E2E/.tmp/fe-build.log"; exit 1; }
fi
cd "$DST"
exec npx next start -H 127.0.0.1 -p 3011
