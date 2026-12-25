import { expect, test, type Page } from "@playwright/test";
import { adminApi, anonApi, json } from "../helpers/api";
import { ADMIN, PRODUCTS, addToCartBtn, rupees } from "../helpers/data";

// A customer places an order through the checkout page -> the owner sees it in Admin > Orders -> changes its status.

async function login(page: Page) {
  await page.goto("/login");
  await page.getByLabel("Email").fill(ADMIN.email);
  await page.getByLabel("Password").fill(ADMIN.password);
  await page.getByRole("button", { name: "Sign in" }).click();
  await page.waitForURL(/\/admin$/);
}

test.describe("Orders: customer -> admin", () => {
  test("place an order, find it in the admin Orders page and change its status", async ({ page, browser }) => {
    // --- customer ---
    await page.goto("/");
    await page.evaluate(() => localStorage.clear());
    await page.goto(`/product/${PRODUCTS.katana.slug}`);
    await addToCartBtn(page).click();
    await expect(page.getByRole("button", { name: /Added/ })).toBeVisible();
    await page.goto("/checkout");
    await page.getByLabel(/Your name/).fill("Order Flow Customer");
    await page.getByLabel(/Phone number/).fill("9822200003");
    await page.getByLabel(/Delivery address/).fill("Flat 4, Rose Villa, Pune 411001");
    await page.getByLabel(/Note/).fill("Please call before delivery");
    await page.evaluate(() => { window.open = (() => null) as any; });
    await page.getByRole("button", { name: /I have paid/ }).click();
    const saved = page.locator("main").getByText(/Your order (ORD-\d{8}-\d{4}) is saved/);
    await expect(saved).toBeVisible();
    const number = (await saved.textContent())!.match(/ORD-\d{8}-\d{4}/)![0];

    // --- owner ---
    const owner = await (await browser.newContext()).newPage();
    await login(owner);
    await owner.goto("/admin/orders");
    await owner.getByLabel("Search orders").fill(number);
    const row = owner.getByRole("link", { name: new RegExp(number) });
    await expect(row).toBeVisible();
    await expect(row).toContainText("Order Flow Customer");
    await expect(row).toContainText(rupees(PRODUCTS.katana.discount));
    await expect(row).toContainText("New");
    await row.click();

    await expect(owner.getByRole("heading", { name: number })).toBeVisible();
    await expect(owner.getByText("Flat 4, Rose Villa, Pune 411001")).toBeVisible();
    await expect(owner.getByText("Please call before delivery")).toBeVisible();
    await expect(owner.getByRole("cell", { name: PRODUCTS.katana.name })).toBeVisible();
    await expect(owner.getByRole("link", { name: "Call" })).toHaveAttribute("href", "tel:+919822200003");
    await expect(owner.getByRole("link", { name: "WhatsApp" })).toHaveAttribute("href", "https://wa.me/919822200003");

    await owner.getByLabel("Order status").selectOption("shipped");
    await expect(owner.locator(".adm-toast")).toContainText("Saved");
    await owner.reload();
    await expect(owner.getByLabel("Order status")).toHaveValue("shipped");

    // the status filter on the list finds it
    await owner.goto("/admin/orders");
    await owner.getByLabel("Filter by status").selectOption("shipped");
    await expect(owner.getByRole("link", { name: new RegExp(number) })).toBeVisible();
    await owner.getByLabel("Filter by status").selectOption("cancelled");
    await expect(owner.getByRole("link", { name: new RegExp(number) })).toHaveCount(0);

    // the dashboard shows the New orders card
    await owner.goto("/admin");
    await expect(owner.getByText("New orders")).toBeVisible();
  });

  test("the server ignores prices sent by the browser", async () => {
    const api = await adminApi();
    const products = await json<any[]>(await api.get("/api/admin/products"));
    const p = products.find((x) => x.slug === PRODUCTS.plain.slug);
    const anon = await anonApi();
    const r = await anon.post("/api/public/orders", { data: { customer_name: "Hacker Test", phone: "9833300004", address: "Nowhere Street 1, Town", items: [{ product_id: p.id, qty: 1, price: 1 }] } });
    expect(r.status()).toBe(422);
    const ok = await anon.post("/api/public/orders", { data: { customer_name: "Honest Test", phone: "9833300005", address: "Nowhere Street 1, Town", items: [{ product_id: p.id, qty: 2 }] } });
    expect(ok.status()).toBe(201);
    expect((await ok.json()).total).toBe(PRODUCTS.plain.price * 2);
  });

  test("hidden and sold-out products cannot be ordered", async () => {
    const api = await adminApi();
    const products = await json<any[]>(await api.get("/api/admin/products"));
    const anon = await anonApi();
    for (const [slug, phone] of [[PRODUCTS.hidden.slug, "9844400006"], [PRODUCTS.soldOut.slug, "9844400007"]]) {
      const p = products.find((x) => x.slug === slug);
      const r = await anon.post("/api/public/orders", { data: { customer_name: "Blocked Test", phone, address: "Nowhere Street 1, Town", items: [{ product_id: p.id, qty: 1 }] } });
      expect(r.status()).toBe(422);
    }
  });

  test("order APIs are closed to visitors", async () => {
    const anon = await anonApi();
    expect((await anon.get("/api/admin/orders")).status()).toBe(401);
    expect((await anon.patch("/api/admin/orders/1/status", { data: { status: "paid" } })).status()).toBe(401);
  });

  test("admin Orders page works at phone width", async ({ browser }) => {
    const ctx = await browser.newContext({ viewport: { width: 360, height: 740 } });
    const page = await ctx.newPage();
    await login(page);
    await page.goto("/admin/orders");
    await expect(page.getByRole("heading", { name: "Orders" })).toBeVisible();
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    expect(overflow).toBe(false);
  });
});
