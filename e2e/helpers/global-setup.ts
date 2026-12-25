import type { FullConfig } from "@playwright/test";
import { mkdirSync } from "node:fs";
import { adminApi, json } from "./api";
import { CATEGORIES, CONTACT, PRODUCTS, QR_PAYLOAD, STORE, UPI_ID, UPI_NOTE } from "./data";
import { makeColourPng, makeQrPng } from "./images";

/** Fills the empty shop with demo content (the same thing the owner does in the admin panel). */
export default async function globalSetup(_: FullConfig) {
  mkdirSync(".tmp", { recursive: true });
  const api = await adminApi();
  const upload = async (buf: Buffer, folder: string, name = "pic.png") => {
    const r = await api.post(`/api/admin/upload?folder=${folder}`, { multipart: { file: { name, mimeType: "image/png", buffer: buf } } });
    if (!r.ok()) throw new Error(`upload failed: ${r.status()} ${await r.text()}`);
    return (await json<{ url: string }>(r)).url;
  };
  const must = async (r: import("@playwright/test").APIResponse, what: string) => {
    if (!r.ok()) throw new Error(`${what} failed: ${r.status()} ${await r.text()}`);
    return r;
  };

  await must(await api.put("/api/admin/settings", { data: { store_name: STORE.name, tagline: STORE.tagline, description: "Hand forged swords.", footer_text: "© E2E Sword Shop", currency_symbol: STORE.currency } }), "settings");
  await must(await api.put("/api/admin/contact", { data: { phone_number: CONTACT.phoneTyped, whatsapp_number: CONTACT.whatsappTyped, default_country_code: "91", whatsapp_message: "Hi", email: CONTACT.email } }), "contact");

  const qrUrl = await upload(await makeQrPng(QR_PAYLOAD), "settings", "qr.png");
  await must(await api.put("/api/admin/payment", { data: { payment_qr_url: qrUrl, payment_upi_id: UPI_ID, payment_note: UPI_NOTE } }), "payment");

  const cat: Record<string, number> = {};
  for (const c of CATEGORIES) cat[c.slug] = (await json(await must(await api.post("/api/admin/categories", { data: { name: c.name, slug: c.slug, description: `${c.name} for everyone` } }), "category"))).id;

  const photos = [await upload(makeColourPng(900, 900, [40, 60, 120]), "products"), await upload(makeColourPng(900, 900, [120, 80, 40]), "products")];
  const mk = async (p: { name: string; slug: string; price: number; category: string; discount?: number; features?: string[] }, extra: Record<string, unknown> = {}) =>
    must(await api.post("/api/admin/products", { data: { name: p.name, slug: p.slug, category_id: cat[p.category], description: `${p.name} description`, features: p.features ?? [], price: p.price, discount_price: p.discount ?? null, images: photos, is_featured: true, ...extra } }), `product ${p.slug}`);
  await mk(PRODUCTS.katana);
  await mk(PRODUCTS.plain);
  await mk(PRODUCTS.dagger);
  await mk(PRODUCTS.soldOut, { in_stock: false });
  await mk(PRODUCTS.hidden, { is_active: false });

  await must(await api.post("/api/admin/banners", { data: { image_url: await upload(makeColourPng(1600, 700, [30, 30, 60]), "banners"), eyebrow: "New", heading: "Forged with fire", subtext: "Hand made blades", button_text: "Shop now", button_link: "/products", is_active: true } }), "banner");
  await must(await api.post("/api/admin/testimonials", { data: { name: "Ravi Kumar", place: "Delhi", rating: 5, review: "Excellent quality sword, arrived fast." } }), "testimonial");
  await must(await api.put("/api/admin/about/about", { data: { title: "About Us", intro: "Who we are", body_html: "<p>We make swords by hand.</p>", image_url: "" } }), "about");
  await must(await api.put("/api/admin/policies/terms", { data: { title: "Terms & Conditions", content_html: "<p>Be kind. Pay on time.</p>" } }), "terms");
  await api.storageState({ path: ".tmp/admin.json" });
  await api.dispose();
}
