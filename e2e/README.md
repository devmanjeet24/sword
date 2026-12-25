# End-to-end tests (Playwright)

These tests open the shop in a real Chrome and click through it like a customer and like the owner.
They run against a **throw-away copy** (own SQLite database, ports 8011 / 3011). Your real Neon database and your
`npm run dev` on port 3000 are never touched.

## Run

```
cd e2e
npm install            # first time only
npm test               # everything (about 5 minutes the first time, it builds the website)
npm run test:headed    # same, but you can watch the browser
npm run report         # open the last HTML report
```

Quick re-runs when you did not change the frontend: `E2E_REUSE_BUILD=1 npm test`.
Run one file: `npx playwright test tests/07`.

Needs: Google Chrome installed, `backend/venv` created, and the Cloudinary keys in `backend/.env`
(pictures are uploaded to a separate folder `sword-e2e-test` and deleted again at the end).

## What is covered

| File | Feature |
|---|---|
| `01-auth-and-security` | login / logout, protected pages, httpOnly cookie, every admin API closed to visitors, docs switched off, brute-force block, upload checks |
| `02-admin-settings-payment` | dashboard checklist, all admin menus, store settings "Saved" message, WhatsApp country code, **upload the payment QR** and scan it |
| `03-admin-catalog` | create / hide / delete categories and products through the screen, bad input refused |
| `04-admin-content-and-users` | banners, home sections, testimonials, About, policies, HTML cleaning (no scripts), add / deactivate admins, change password |
| `05-storefront` | home, products, category, product page, sold-out, hidden products, 404 + noindex, WhatsApp button |
| `06-cart` | add, quantity, remove, remember after reload, broken browser storage |
| `07-checkout-payment-qr` | order total, **QR scanned from the page and decoded**, UPI ID + copy, "pay in UPI app" link, WhatsApp order text, outdated cart lines, "no QR yet" message |
| `08-contact-form` | contact details and the WhatsApp message form |
| `09-responsive` | no sideways scrolling at 360 / 390 / 768 / 1280 px on public and admin pages |

Cart, storefront and checkout tests run twice: on a laptop and on a phone (Pixel 7).
