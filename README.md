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

## Public site (design phase)

The storefront under `frontend/app/(public)` is design-only: it runs on local dummy data and does not call the backend yet. The visual rules live in `DESIGN_BRIEF.md`.

**Change the store name, logo, phone, email or navigation: `frontend/lib/site.ts`.**
`siteConfig` is the single source of truth (name, logo text, tagline, WhatsApp and phone numbers, email, nav links, footer links, categories). Nothing else in the code hardcodes these. The logo is plain text (`logoText`) for now; to use an image later, edit `components/site/Navbar.tsx` and `Footer.tsx`.

**Products: `frontend/lib/products.ts`.**
It holds 12 dummy products and the helpers the pages use (`getAllProducts`, `getProductBySlug`, `getProductsByCategory`, `getBestsellers`). Edit or add entries there and every page updates. Leave `images: []` to show the gradient placeholder; to use photos, put files in `frontend/public/images/` and list them as `"/images/sword-1.jpg"`. For images on another domain, also add it under `images.remotePatterns` in `next.config.ts`.

**Colors, fonts, spacing: `frontend/app/globals.css`** (CSS variables at the top).

**Cart:** client-side only (`lib/cart.tsx`), saved in the browser's localStorage.

**Still pending**
- Checkout: the button in the cart drawer is a disabled placeholder.
- Backend integration: products, orders and the contact form are not connected to FastAPI.
- Real photos, final logo and store name, final policy text (the policy pages are placeholders, not legal advice).

## Security notes
- Role is never accepted from the client; `/api/admin/*` is protected by `require_admin` on the backend.
- `frontend/proxy.ts` (formerly middleware) and `app/admin/layout.tsx` are convenience filters only.
- In production set `COOKIE_SECURE=true` (HTTPS) and a strong `SECRET_KEY`.
