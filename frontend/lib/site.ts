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
  contact: { phone: string; whatsapp: string; whatsapp_message: string; email: string };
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
  contact: { phone: "", whatsapp: "", whatsapp_message: "", email: "" },
  categories: [],
  pages: {},
  has_banners: false,
};

/** wa.me link for the number saved in the admin panel, or "" when no number is set. */
export const whatsappLink = (contact: SiteData["contact"], text?: string) => {
  const digits = contact.whatsapp.replace(/\D/g, "");
  if (!digits) return "";
  const message = text ?? contact.whatsapp_message;
  return `https://wa.me/${digits}${message ? `?text=${encodeURIComponent(message)}` : ""}`;
};

/** tel: link for the phone number saved in the admin panel, or "". */
export const telLink = (contact: SiteData["contact"]) => {
  const n = contact.phone.replace(/[^\d+]/g, "");
  return n ? `tel:${n}` : "";
};

export const formatPrice = (n: number, currency = "₹") => `${currency}${n.toLocaleString("en-IN")}`;

export const discountPercent = (p: Pick<Product, "price" | "original_price">) =>
  p.original_price ? Math.round(((p.original_price - p.price) / p.original_price) * 100) : 0;
