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
