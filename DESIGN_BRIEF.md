# Design brief
- Store sells ceremonial/combat-style blades. Reference feel: clean, warm,
  heritage, but SIMPLE. Do not copy any text, images or branding from other
  sites. Write original placeholder copy.
- NO announcement/promo bar at the top.
- Navbar links: Home, Categories (dropdown: Wedding Swords, Special Swords,
  Japanese Swords, Small Kirpans & Kataars, Wall Hanging Special),
  All Products, and a cart icon with item count badge.
  NOT included: Track Your Order, Guides & Blog.
- All Products page shows every product.
- NO "promise strip" (secure checkout / returns etc). No trust strip.
- Home page must be SHORT: Hero, Categories grid, Bestsellers (4 products),
  short craft story, 3 testimonials. Nothing else.
- Simple design with a few light animations only (fade/slide on scroll,
  hover effects). No heavy libraries, CSS only.
- Floating buttons fixed on the RIGHT side: WhatsApp and Call.
- Footer: short description, Information links (Our Story, About Us,
  Refund Policy, Privacy Policy, Terms, Shipping Policy), Contact (email,
  phone). Copyright line with current year.
- Logo and store name are NOT decided: use a placeholder text logo driven
  by one config file so it can be changed in one place.
- Cart: add to cart, quantity change, remove, subtotal, and a "Checkout"
  button that opens the checkout page.
- Checkout is a QR payment page (no payment gateway, nothing else shown):
  it lists the order and the total, and shows the owner's own UPI QR code
  (uploaded in Admin > Store & contact), UPI ID with a Copy button.
  The customer pays by scanning the QR, fills in name, phone and delivery
  address, then presses "I have paid". The order is saved in the database
  FIRST; only after that WhatsApp opens with the full order text and the
  order number, and only then is the cart cleared. If saving fails, an
  error is shown, WhatsApp does not open and the cart is kept.
- Order totals are always computed by the server from the current database
  prices; the browser only sends product ids and quantities. Hidden and
  sold-out products cannot be ordered.
- The admin has an Orders page (list, search, status filter, detail with
  call/WhatsApp links, status: new / paid / shipped / delivered / cancelled).
- Mobile-first, fully responsive.
- Prices in Indian rupees (₹).
