# Sword – website + admin panel (one repo, one domain)

- `frontend/` Next.js (App Router): public site at `/`, admin panel at `/admin`
- `backend/` FastAPI: API under `/api`
- Next.js rewrites `/api/*` to FastAPI, so the browser only talks to one origin and the httpOnly auth cookie is first-party.

## First-time setup (database, images, admin)
Everything on the site is managed from the admin panel and stored in a Neon (free PostgreSQL) database; pictures live on Cloudinary (free).

```bash
cd backend
python3 -m venv venv && source venv/bin/activate
pip install -r requirements.txt
cp .env.example .env            # then fill in DATABASE_URL, SECRET_KEY, ADMIN_*, CLOUDINARY_*
python -m alembic upgrade head  # creates all tables in Neon
python -m scripts.seed          # creates the first admin + empty default rows
uvicorn app.main:app --port 8000
```

```bash
cd frontend
cp .env.local.example .env.local   # BACKEND_URL must match the backend port
npm install
npm run dev
```
Website: http://localhost:3000 - Admin panel: http://localhost:3000/login (then /admin). API docs: http://localhost:8000/docs

More admins can be added with `python -m scripts.create_admin you@example.com 'password'`.

## How the site gets its content
The storefront has no hardcoded content. Pages read from `/api/public/*` (see `frontend/lib/data.ts`) on every request, so admin changes show immediately. Admin writes go through `/api/admin/*`, which requires a logged-in admin (checked on the backend). Images are validated, resized to max 1200 px and compressed (WebP) before upload to Cloudinary; only the URL is stored.

## Deploying
One small VPS (Ubuntu) runs everything: **Nginx** in front, **Next.js** and **FastAPI** as two services, and ONE domain (`https://shop.example.com`) that serves the site, `/admin` and `/api`. The database stays on Neon and pictures on Cloudinary (both free). Nothing here is done automatically: run it by hand, in this order.

**1. Backend settings** (`/srv/sword/backend/.env`, never committed; fake values shown):
```
ENVIRONMENT=production
DATABASE_URL=postgresql://USER:PASSWORD@ep-xxxx.REGION.aws.neon.tech/neondb?sslmode=require
SECRET_KEY=<python -c "import secrets; print(secrets.token_urlsafe(48))">
FRONTEND_URL=https://shop.example.com
TRUST_PROXY_HEADERS=true
ADMIN_EMAIL=owner@example.com
ADMIN_PASSWORD=<a strong password, min 10 characters>
CLOUDINARY_CLOUD_NAME=... CLOUDINARY_API_KEY=... CLOUDINARY_API_SECRET=...
```
`ENVIRONMENT=production` makes the login cookie https-only, and the backend refuses to start with a missing/default/short `SECRET_KEY`. API docs are switched off. The frontend needs `BACKEND_URL=http://127.0.0.1:8000` when it is built (`/api/*` is also rewritten to it).

**2. First deploy, exact order**
```bash
# 1. BACKUP the database first (Neon: use the direct connection string)
pg_dump "$DATABASE_URL" > backup-$(date +%F).sql

# 2. Build / install
cd /srv/sword/backend  && python3 -m venv venv && source venv/bin/activate && pip install -r requirements.txt
cd /srv/sword/frontend && npm ci && BACKEND_URL=http://127.0.0.1:8000 npm run build

# 3. Create / update the tables
cd /srv/sword/backend && source venv/bin/activate && python -m alembic upgrade head

# 4. Create the FIRST admin (reads ADMIN_EMAIL / ADMIN_PASSWORD from .env). Extra admins: python -m scripts.create_admin email 'password'
python -m scripts.seed

# 5. Start the two services (systemd), then Nginx
sudo systemctl enable --now sword-api sword-web
sudo nginx -t && sudo systemctl reload nginx
curl https://shop.example.com/api/public/health     # -> {"status":"ok"}
```
Later updates: backup, `git pull`, rebuild the frontend, `alembic upgrade head`, `sudo systemctl restart sword-api sword-web`.

**systemd** (`/etc/systemd/system/sword-api.service` and `sword-web.service`, run as a normal user, not root):
```
[Service]  # sword-api
WorkingDirectory=/srv/sword/backend
ExecStart=/srv/sword/backend/venv/bin/uvicorn app.main:app --host 127.0.0.1 --port 8000
Restart=always

[Service]  # sword-web
WorkingDirectory=/srv/sword/frontend
Environment=BACKEND_URL=http://127.0.0.1:8000
ExecStart=/usr/bin/npm run start -- -H 127.0.0.1 -p 3000
Restart=always
```
(each file also needs `[Unit] After=network.target`, `[Install] WantedBy=multi-user.target` and a `User=`.)

**Nginx** (`/etc/nginx/sites-available/shop`; get the https certificate with `sudo certbot --nginx -d shop.example.com`):
```
server {
  server_name shop.example.com;
  client_max_body_size 10m;                       # photo uploads
  location /api/ {                                # FastAPI
    proxy_pass http://127.0.0.1:8000;
    proxy_set_header Host $host;
    proxy_set_header X-Forwarded-For $remote_addr;   # real visitor address (order rate limit); overwrite, never append
    proxy_set_header X-Forwarded-Proto $scheme;
  }
  location / {                                    # Next.js: the site and /admin
    proxy_pass http://127.0.0.1:3000;
    proxy_set_header Host $host;
    proxy_set_header X-Forwarded-For $remote_addr;
    proxy_set_header X-Forwarded-Proto $scheme;
  }
}
```
Only ports 22, 80 and 443 should be open (firewall); 3000 and 8000 listen on 127.0.0.1 only. Keep `TRUST_PROXY_HEADERS=true` only while Nginx is in front.

**Orders** are saved in the `orders` table (admin menu: Orders). The "orders per hour" limits are 10 per visitor and 5 per phone number (`ORDERS_PER_HOUR_IP`, `ORDERS_PER_HOUR_PHONE`).

## Tests

There are two kinds of tests. They are separate and can be run on their own.

| | Unit tests | End-to-end (e2e) tests |
|---|---|---|
| Where | `backend/tests/` and `frontend/tests/unit/` | `e2e/` |
| What they check | One small piece of code at a time (a function, a form rule, one button) | The whole shop in a real Chrome, clicking like a customer / the owner |
| Needs | Nothing running. No browser, no internet, no Neon, no Cloudinary (both are faked) | Builds a test copy of the site, uses Chrome and Cloudinary |
| Speed | about 20 seconds in total | about 5 minutes |

### Unit tests: backend (pytest)

```bash
cd backend && source venv/bin/activate
pip install -r requirements-dev.txt        # first time only
pytest -q                                  # run everything
pytest -q --cov=app --cov-report=term-missing   # with a coverage table
```

Uses its own in-memory SQLite database and never reads `backend/.env`. Covers: password hashing and login tokens, who may call which endpoint (visitor / customer / admin / super admin, every `/api/admin/*` route is checked automatically), web-address (slug) rules, input validation, HTML cleaning, phone numbers, image upload rules, prices and what is hidden from visitors, login rate limit, admin users and password change.

### Unit tests: frontend (Vitest + React Testing Library)

```bash
cd frontend
npm install                  # first time only
npm run test:unit            # run everything
npm run test:unit:watch      # re-run while you edit
npm run test:unit:coverage   # with a coverage table (html report in frontend/coverage/)
```

Covers: the cart (add, quantity limits, totals, saved cart and broken saved data), price formatting and discount %, WhatsApp / call links, the API helper and error messages, the product list filter and sort, product card, product buy box and gallery, mobile menu and categories menu, cart drawer, checkout page (totals, QR, UPI link, WhatsApp text, outdated prices), contact form and the focus handling of pop-ups.

### End-to-end tests (Playwright)

See [e2e/README.md](e2e/README.md): `cd e2e && npm test`.
