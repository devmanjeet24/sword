// The demo shop the tests build. Every spec relies on these values.
export const ADMIN = { email: "e2e-admin@example.com", password: "E2e-Admin-Pass-2026" };

export const STORE = { name: "E2E Sword Shop", tagline: "Hand forged", currency: "₹" };
export const CONTACT = { whatsappTyped: "98765 43210", whatsappFull: "919876543210", phoneTyped: "98765 43211", email: "hello@e2e-shop.test" };

// The payment QR the "owner" uploads. The tests scan the QR shown on the checkout page and expect exactly this text.
export const UPI_ID = "e2eshop@okaxis";
export const UPI_NOTE = "Please write your name in the payment remark.";
export const QR_PAYLOAD = `upi://pay?pa=${UPI_ID}&pn=E2E%20Sword%20Shop&cu=INR`;

export const CATEGORIES = [
  { name: "Katana Swords", slug: "katana-swords" },
  { name: "Daggers", slug: "daggers" },
];

export const PRODUCTS = {
  katana: { name: "Samurai Katana", slug: "samurai-katana", price: 1500, discount: 1200, category: "katana-swords", features: ["Sharp", "Hand forged"] },
  plain: { name: "Plain Blade", slug: "plain-blade", price: 1600, category: "katana-swords" },
  dagger: { name: "Night Dagger", slug: "night-dagger", price: 700, category: "daggers" },
  soldOut: { name: "Rusty Sword", slug: "rusty-sword", price: 900, category: "daggers" },
  hidden: { name: "Secret Prototype", slug: "secret-prototype", price: 5000, category: "daggers" },
};

export const rupees = (n: number) => `₹${n.toLocaleString("en-IN")}`;

import type { Page } from "@playwright/test";
/** The main "Add to cart" button of the product being viewed (related products below also have their own buttons). */
export const addToCartBtn = (page: Page) => page.locator("main").getByRole("button", { name: "Add to cart" }).first();
