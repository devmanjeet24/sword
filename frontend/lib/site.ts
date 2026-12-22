// Types and small helpers for data that comes from the admin panel (via the API).
// Nothing about the store (name, numbers, categories ...) is written in code any more.

export type Category = { id: number; slug: string; name: string; description: string; image_url: string };

export type Product = {
  id: number;
  slug: string;
  name: string;
  description: string;
  features: string[];
  price: number; // what the customer pays
  original_price: number | null; // struck-through regular price when on sale
  in_stock: boolean;
  is_featured: boolean;
  images: string[];
  category: { slug: string; name: string } | null;
};

export type SiteData = {
  store: { name: string; tagline: string; description: string; logo_url: string; favicon_url: string; footer_text: string; currency: string };
  contact: { phone: string; phone_tel: string; whatsapp: string; whatsapp_message: string; email: string };
  payment: { qr_url: string; upi_id: string; note: string };
  categories: Category[];
  pages: Record<string, boolean>; // page slug -> has content
  has_banners: boolean;
};

export type Banner = { id: number; image_url: string; eyebrow: string; heading: string; subtext: string; button_text: string; button_link: string };
export type HomeSection = { eyebrow: string; title: string; subtitle: string; body: string; image_url: string; button_text: string; button_link: string; is_visible: boolean };
export type Testimonial = { id: number; name: string; place: string; photo_url: string; rating: number; review: string };
export type HomeData = { banners: Banner[]; sections: Record<string, HomeSection>; featured: Product[]; testimonials: Testimonial[] };

export const emptySite: SiteData = {
  store: { name: "", tagline: "", description: "", logo_url: "", favicon_url: "", footer_text: "", currency: "₹" },
  contact: { phone: "", phone_tel: "", whatsapp: "", whatsapp_message: "", email: "" },
  payment: { qr_url: "", upi_id: "", note: "" },
  categories: [],
  pages: {},
  has_banners: false,
};

/** wa.me link for the number saved in the admin panel, or "" when no number is set. */
export const whatsappLink = (contact: SiteData["contact"], text?: string) => {
  const digits = contact.whatsapp.replace(/\D/g, ""); // the API already adds the country code
  if (!digits) return "";
  const message = text ?? contact.whatsapp_message;
  return `https://wa.me/${digits}${message ? `?text=${encodeURIComponent(message)}` : ""}`;
};

/** tel: link for the phone number saved in the admin panel, or "". */
export const telLink = (contact: SiteData["contact"]) => {
  const n = contact.phone_tel.replace(/[^\d+]/g, ""); // the API sends it as +<country code><number>
  return n ? `tel:${n}` : "";
};

/**
 * Full international number (digits only) for what the admin typed. Same rules as the backend:
 * "+91 98765 43210" or "0091..." are used as they are; a 10-digit number (a leading 0 is ignored) gets the country code.
 * Used for the live preview in the admin panel.
 */
export function fullNumber(raw: string, countryCode = "91"): string {
  const t = raw.trim();
  const digits = t.replace(/\D/g, "");
  if (!digits) return "";
  const international = t.startsWith("+") || t.startsWith("00");
  const local = digits.replace(/^0+/, "");
  const cc = countryCode.replace(/\D/g, "").replace(/^0+/, "") || "91";
  return !international && local.length === 10 ? cc + local : local;
}

export const formatPrice = (n: number, currency = "₹") => `${currency}${n.toLocaleString("en-IN")}`;

export const discountPercent = (p: Pick<Product, "price" | "original_price">) =>
  p.original_price ? Math.round(((p.original_price - p.price) / p.original_price) * 100) : 0;
