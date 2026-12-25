import { expect, test } from "@playwright/test";
import { CATEGORIES, CONTACT, PRODUCTS, STORE, addToCartBtn, rupees } from "../helpers/data";

// What a visitor sees on the public website. All content comes from the database (seeded by helpers/global-setup.ts).

test.describe("Storefront pages", () => {
  test("home page shows the shop name, banner, categories, featured products and a review", async ({ page }) => {
    await page.goto("/");
    await expect(page).toHaveTitle(new RegExp(STORE.name));
    await expect(page.getByRole("heading", { name: "Forged with fire" })).toBeVisible();
    await expect(page.locator("main").getByText(CATEGORIES[0].name).first()).toBeVisible();
    await expect(page.getByText(PRODUCTS.katana.name).first()).toBeVisible();
    await expect(page.getByText("Excellent quality sword, arrived fast.")).toBeVisible();
  });

  test("products page lists only visible products, with sale price and stock state", async ({ page }) => {
    await page.goto("/products");
    await expect(page.getByText(PRODUCTS.katana.name).first()).toBeVisible();
    await expect(page.getByText(rupees(PRODUCTS.katana.discount)).first()).toBeVisible();
    await expect(page.getByText(rupees(PRODUCTS.katana.price)).first()).toBeVisible(); // struck-out old price
    await expect(page.getByText(PRODUCTS.soldOut.name).first()).toBeVisible();
    await expect(page.getByText("Out of stock").first()).toBeVisible();
    await expect(page.getByText(PRODUCTS.hidden.name)).toHaveCount(0); // hidden in admin -> never shown
  });

  test("category page shows only that category's products", async ({ page }) => {
    await page.goto(`/category/${CATEGORIES[1].slug}`);
    await expect(page.getByText(PRODUCTS.dagger.name).first()).toBeVisible();
    await expect(page.getByText(PRODUCTS.katana.name)).toHaveCount(0);
  });

  test("product page shows price, discount, highlights, stock and both buy buttons", async ({ page }) => {
    await page.goto(`/product/${PRODUCTS.katana.slug}`);
    await expect(page.getByRole("heading", { name: PRODUCTS.katana.name, level: 1 })).toBeVisible();
    await expect(page.getByText(rupees(PRODUCTS.katana.discount)).first()).toBeVisible();
    await expect(page.locator("main").getByText("Hand forged").first()).toBeVisible();
    await expect(page.getByText("In stock")).toBeVisible();
    await expect(addToCartBtn(page)).toBeEnabled();
    await expect(page.getByRole("button", { name: /Order on WhatsApp/ })).toBeVisible();
  });

  test("sold-out product cannot be added to the cart", async ({ page }) => {
    await page.goto(`/product/${PRODUCTS.soldOut.slug}`);
    await expect(page.getByText("Out of stock").first()).toBeVisible();
    await expect(page.locator("main").getByRole("button", { name: "Out of stock" }).first()).toBeDisabled();
  });

  test("hidden / unknown products and categories show a not-found page that Google will not index", async ({ page }) => {
    for (const path of [`/product/${PRODUCTS.hidden.slug}`, "/product/does-not-exist", "/category/does-not-exist"]) {
      await page.goto(path);
      await expect(page.locator('meta[name="robots"]').first()).toHaveAttribute("content", /noindex/);
      await expect(page.getByText(PRODUCTS.hidden.name)).toHaveCount(0);
    }
    const res = await page.goto("/totally-unknown-page");
    expect(res?.status()).toBe(404);
  });

  test("about page and a filled policy page show admin-written text", async ({ page }) => {
    await page.goto("/about");
    await expect(page.getByText("We make swords by hand.")).toBeVisible();
    await page.goto("/terms");
    await expect(page.getByText("Be kind. Pay on time.")).toBeVisible();
  });

  test("an empty policy page is hidden from Google (noindex) until the owner writes it", async ({ page }) => {
    await page.goto("/refund-policy");
    await expect(page.locator('meta[name="robots"]').first()).toHaveAttribute("content", /noindex/);
  });

  test("floating WhatsApp button uses the number from the admin panel (country code added)", async ({ page }) => {
    await page.goto("/");
    const href = await page.getByRole("link", { name: "Chat on WhatsApp" }).first().getAttribute("href");
    expect(href).toContain(`wa.me/${CONTACT.whatsappFull}`);
  });

  test("the main pages load without browser errors", async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
    for (const p of ["/", "/products", `/category/${CATEGORIES[0].slug}`, `/product/${PRODUCTS.plain.slug}`, "/about", "/contact", "/checkout"]) {
      await page.goto(p);
      await page.waitForLoadState("networkidle");
    }
    expect(errors, errors.join("\n")).toEqual([]);
  });
});
