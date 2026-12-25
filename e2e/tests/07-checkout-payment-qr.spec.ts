import { expect, test, type Page } from "@playwright/test";
import { adminApi, json } from "../helpers/api";
import { PRODUCTS, QR_PAYLOAD, UPI_ID, UPI_NOTE, CONTACT, addToCartBtn, rupees } from "../helpers/data";
import { makeQrPng, scanQr } from "../helpers/images";

// The most important flow of the shop: the customer pays by scanning the owner's own QR code.

async function fillCart(page: Page, items: { slug: string; qty: number }[]) {
  for (const it of items) {
    await page.goto(`/product/${it.slug}`);
    for (let i = 1; i < it.qty; i++) await page.getByRole("button", { name: "Increase quantity" }).click();
    await addToCartBtn(page).click();
    await expect(page.getByRole("button", { name: /Added/ })).toBeVisible();
  }
}

test.describe("Checkout page with the owner's payment QR code", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
    await page.evaluate(() => localStorage.clear());
  });

  test("empty cart: friendly message and a link to the products", async ({ page }) => {
    await page.goto("/checkout");
    await expect(page.locator("main").getByText("Your cart is empty")).toBeVisible();
    await expect(page.getByRole("link", { name: "Browse products" })).toBeVisible();
  });

  test("shows the order lines and the correct total (sale price used)", async ({ page }) => {
    await fillCart(page, [{ slug: PRODUCTS.katana.slug, qty: 2 }, { slug: PRODUCTS.dagger.slug, qty: 1 }]);
    await page.goto("/checkout");
    const total = PRODUCTS.katana.discount * 2 + PRODUCTS.dagger.price;
    await expect(page.locator("main").getByText(PRODUCTS.katana.name)).toBeVisible();
    await expect(page.locator("main").getByText(PRODUCTS.dagger.name)).toBeVisible();
    await expect(page.locator("main").getByText("Total to pay").locator("..")).toContainText(rupees(total));
    await expect(page.locator("main").getByText("Amount to pay").locator("..")).toContainText(rupees(total));
  });

  test("the QR on the page can really be SCANNED and gives the owner's payment text", async ({ page }) => {
    await fillCart(page, [{ slug: PRODUCTS.plain.slug, qty: 1 }]);
    await page.goto("/checkout");
    const img = page.locator("main").getByRole("img", { name: /QR/i }).first();
    await expect(img).toBeVisible();
    await expect.poll(() => img.evaluate((el: HTMLImageElement) => el.complete && el.naturalWidth > 0), { timeout: 30_000 }).toBe(true);
    const shot = await img.screenshot(); // what a phone camera would see
    expect(scanQr(shot)).toBe(QR_PAYLOAD);
  });

  test("UPI ID, owner's note, copy button and 'open in UPI app' link with the right amount", async ({ page, context, baseURL }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"], { origin: baseURL });
    await fillCart(page, [{ slug: PRODUCTS.plain.slug, qty: 1 }]);
    await page.goto("/checkout");
    await expect(page.locator("main").getByText(UPI_ID)).toBeVisible();
    await expect(page.locator("main").getByText(UPI_NOTE)).toBeVisible();
    await page.getByRole("button", { name: "Copy" }).click();
    await expect(page.getByRole("button", { name: /Copied/ })).toBeVisible();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(UPI_ID);
    const upi = await page.getByRole("link", { name: /Pay in my UPI app/ }).getAttribute("href");
    const u = new URL(upi!);
    expect(u.protocol).toBe("upi:");
    expect(u.searchParams.get("pa")).toBe(UPI_ID);
    expect(Number(u.searchParams.get("am"))).toBe(PRODUCTS.plain.price);
    expect(u.searchParams.get("cu")).toBe("INR");
  });

  test("'I have paid' saves the order first, then opens WhatsApp with the order number", async ({ page }) => {
    await fillCart(page, [{ slug: PRODUCTS.katana.slug, qty: 2 }]);
    await page.goto("/checkout");
    await page.getByLabel(/Your name/).fill("Asha Checkout");
    await page.getByLabel(/Phone number/).fill("9811100001");
    await page.getByLabel(/Delivery address/).fill("12 MG Road, Pune, 411001");
    await page.evaluate(() => { (window as any).__opened = []; window.open = ((u: string) => { (window as any).__opened.push(u); return null; }) as any; });
    await page.getByRole("button", { name: /I have paid/ }).click();
    await expect(page.locator("main").getByText(/Your order ORD-\d{8}-\d{4} is saved/)).toBeVisible();
    const opened: string[] = await page.evaluate(() => (window as any).__opened);
    expect(opened).toHaveLength(1);
    expect(opened[0]).toContain(`wa.me/${CONTACT.whatsappFull}`);
    const text = decodeURIComponent(opened[0].split("text=")[1]);
    expect(text).toMatch(/order ORD-\d{8}-\d{4}/);
    expect(text).toContain("Asha Checkout");
    expect(text).toContain("12 MG Road");
    expect(text).toContain(`2 x ${PRODUCTS.katana.name}`);
    expect(text).toContain(rupees(PRODUCTS.katana.discount * 2));
    // the cart was emptied only after the order was saved
    expect(await page.evaluate(() => JSON.parse(localStorage.getItem("cart:v1") || "[]"))).toEqual([]);
  });

  test("if the order cannot be saved: clear error, no WhatsApp, cart kept", async ({ page }) => {
    await fillCart(page, [{ slug: PRODUCTS.plain.slug, qty: 1 }]);
    await page.goto("/checkout");
    await page.getByLabel(/Your name/).fill("Asha Failing");
    await page.getByLabel(/Phone number/).fill("9811100002");
    await page.getByLabel(/Delivery address/).fill("12 MG Road, Pune, 411001");
    await page.route("**/api/public/orders", (r) => r.fulfill({ status: 503, contentType: "application/json", body: JSON.stringify({ detail: "Could not save your order right now. Please try again." }) }));
    await page.evaluate(() => { (window as any).__opened = []; window.open = ((u: string) => { (window as any).__opened.push(u); return null; }) as any; });
    await page.getByRole("button", { name: /I have paid/ }).click();
    await expect(page.getByRole("alert").filter({ hasText: "Could not save your order" })).toBeVisible();
    expect(await page.evaluate(() => (window as any).__opened)).toHaveLength(0);
    expect(await page.evaluate(() => JSON.parse(localStorage.getItem("cart:v1") || "[]"))).toHaveLength(1);
    await expect(page.getByRole("button", { name: /I have paid/ })).toBeEnabled();
  });

  test("old prices and removed / sold-out products in the cart are corrected, never charged wrongly", async ({ page }) => {
    const all = await json<any[]>(await (await adminApi()).get("/api/admin/products"));
    const find = (slug: string) => all.find((p) => p.slug === slug);
    const lines = [
      { productId: String(find(PRODUCTS.plain.slug).id), slug: PRODUCTS.plain.slug, name: PRODUCTS.plain.name, price: 1, image: "", qty: 1 }, // outdated price
      { productId: "999999", slug: "ghost", name: "Ghost Blade", price: 50, image: "", qty: 1 }, // does not exist any more
      { productId: String(find(PRODUCTS.soldOut.slug).id), slug: PRODUCTS.soldOut.slug, name: PRODUCTS.soldOut.name, price: 900, image: "", qty: 1 }, // sold out
    ];
    await page.goto("/");
    await page.evaluate((l) => localStorage.setItem("cart:v1", JSON.stringify(l)), lines);
    await page.goto("/checkout");
    await expect(page.locator("main").getByText("Price updated")).toBeVisible();
    await expect(page.locator("main").getByText("No longer available")).toBeVisible();
    await expect(page.locator("main").getByText("Out of stock")).toBeVisible();
    await expect(page.locator("main").getByText("Total to pay").locator("..")).toContainText(rupees(PRODUCTS.plain.price));
  });

  test("when the owner has not added a QR yet, customers see a polite message instead of a broken page", async ({ page }) => {
    const api = await adminApi();
    const current = await json(await api.get("/api/admin/payment"));
    try {
      await api.put("/api/admin/payment", { data: { ...current, payment_qr_url: "" } });
      await fillCart(page, [{ slug: PRODUCTS.plain.slug, qty: 1 }]);
      await page.goto("/checkout");
      await expect(page.locator("main").getByText(/Online payment details are not available yet/)).toBeVisible();
      await expect(page.locator("main").getByRole("img", { name: /QR/i })).toHaveCount(0);
    } finally {
      // Removing the QR also deletes its file from Cloudinary (by design), so put back a NEW upload, not the old link.
      const up = await api.post("/api/admin/upload?folder=settings", { multipart: { file: { name: "qr.png", mimeType: "image/png", buffer: await makeQrPng(QR_PAYLOAD) } } });
      await api.put("/api/admin/payment", { data: { ...current, payment_qr_url: (await up.json()).url } });
    }
  });
});
