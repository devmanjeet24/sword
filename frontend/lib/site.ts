// Single source of truth for store identity, contact details and navigation.
// Change the name / logo text / contacts here and the whole site updates.

export type Category = { slug: string; name: string; blurb: string };

export const categories: Category[] = [
  { slug: "wedding-swords", name: "Wedding Swords", blurb: "Ceremonial blades for the big day." },
  { slug: "special-swords", name: "Special Swords", blurb: "Talwars, dhals and heritage pieces." },
  { slug: "japanese-swords", name: "Japanese Swords", blurb: "Katana-style forged blades." },
  { slug: "kirpans-kataars", name: "Small Kirpans & Kataars", blurb: "Compact, carry-friendly blades." },
  { slug: "wall-hanging", name: "Wall Hanging Special", blurb: "Display pieces for your home." },
];

export const siteConfig = {
  name: "Your Store Name", // placeholder - not decided yet
  logoText: "Your Store Name", // text logo; swap for an image later
  tagline: "Hand-forged blades with heritage",
  description:
    "Hand-forged ceremonial and heritage blades, made by skilled craftsmen and finished with care.",
  whatsappNumber: "919999999999", // digits only, with country code (for wa.me links)
  phoneNumber: "+919999999999",
  email: "hello@example.com",
  nav: [
    { label: "Home", href: "/" },
    { label: "Categories", href: "/categories", children: categories.map((c) => ({ label: c.name, href: `/category/${c.slug}`, description: c.blurb })) },
    { label: "All Products", href: "/products" },
  ] as { label: string; href: string; children?: { label: string; href: string; description?: string }[] }[],
  footerLinks: [
    { label: "Our Story", href: "/our-story" },
    { label: "About Us", href: "/about" },
    { label: "Refund Policy", href: "/refund-policy" },
    { label: "Privacy Policy", href: "/privacy-policy" },
    { label: "Terms", href: "/terms" },
    { label: "Shipping Policy", href: "/shipping-policy" },
  ],
  currency: "₹",
};

export const whatsappLink = (text = "Hello! I have a question about a product.") =>
  `https://wa.me/${siteConfig.whatsappNumber}?text=${encodeURIComponent(text)}`;

export const formatPrice = (n: number) => `${siteConfig.currency}${n.toLocaleString("en-IN")}`;
