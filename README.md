# Sword – website + admin panel (one repo, one domain)

- `frontend/` Next.js (App Router): public site at `/`, admin panel at `/admin`
- `backend/` FastAPI: API under `/api`
- Next.js rewrites `/api/*` to FastAPI, so the browser only talks to one origin and the httpOnly auth cookie is first-party.

## Run the backend (port 8000)
```bash
cd backend
cp .env.example .env          # then edit SECRET_KEY
source venv/bin/activate
uvicorn app.main:app --reload --port 8000
```
Docs: http://localhost:8000/docs

## Run the frontend (port 3000)
```bash
cd frontend
cp .env.local.example .env.local
npm install
npm run dev
```
Open http://localhost:3000 (admin: http://localhost:3000/admin).

## Create the first admin
Registration always creates role `user`; admins are made from the CLI:
```bash
cd backend && source venv/bin/activate
python -m scripts.create_admin you@example.com 'your-password'   # add --superadmin for superadmin
```

## Security notes
- Role is never accepted from the client; `/api/admin/*` is protected by `require_admin` on the backend.
- `frontend/proxy.ts` (formerly middleware) and `app/admin/layout.tsx` are convenience filters only.
- In production set `COOKIE_SECURE=true` (HTTPS) and a strong `SECRET_KEY`.
