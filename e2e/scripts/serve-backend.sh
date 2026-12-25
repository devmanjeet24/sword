#!/usr/bin/env bash
# Starts a THROW-AWAY backend for the tests: its own SQLite database, port 8011, Cloudinary folder "sword-e2e-test".
# It never touches your real Neon database.
set -euo pipefail
E2E="$(cd "$(dirname "$0")/.." && pwd)"
mkdir -p "$E2E/.tmp"
rm -f "$E2E/.tmp/e2e.db"
cd "$E2E/../backend"
source venv/bin/activate
export DATABASE_URL="sqlite:///$E2E/.tmp/e2e.db"
export SECRET_KEY="$(python -c 'import secrets; print(secrets.token_urlsafe(48))')"
export ADMIN_EMAIL="e2e-admin@example.com"
export ADMIN_PASSWORD="E2e-Admin-Pass-2026"
export CLOUDINARY_FOLDER="sword-e2e-test"
export FRONTEND_URL="http://127.0.0.1:3011"
export COOKIE_SECURE="false"
# the real limits (10/hour) are covered by the unit tests; the browser tests place many orders from one address
export ORDERS_PER_HOUR_IP="1000"
export ORDERS_PER_HOUR_PHONE="1000"
python -m alembic upgrade head >/dev/null
python -m scripts.seed >/dev/null
exec python -m uvicorn app.main:app --host 127.0.0.1 --port 8011
