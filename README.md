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
