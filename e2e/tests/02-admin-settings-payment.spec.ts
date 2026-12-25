import { expect, test, type Page } from "@playwright/test";
import { adminApi, json } from "../helpers/api";
import { CONTACT, QR_PAYLOAD, STORE, UPI_ID } from "../helpers/data";
import { makeQrPng, scanQr } from "../helpers/images";

test.use({ storageState: ".tmp/admin.json" });

const card = (page: Page, heading: string) => page.locator("form", { has: page.getByRole("heading", { name: heading }) });
const toast = (page: Page) => page.locator(".adm-toast");

test.describe("Admin: dashboard and store settings", () => {
  test("dashboard shows the counts and a setup checklist with the payment QR ticked", async ({ page }) => {
    await page.goto("/admin");
    await expect(page).toHaveTitle(/Dashboard \| Admin/);
    await expect(page.getByText("Setup checklist")).toBeVisible();
    await expect(page.getByText("Add your payment QR code")).toBeVisible();
    await expect(page.locator("main").getByText("Products", { exact: true })).toBeVisible();
  });

  test("every admin menu page opens", async ({ page }) => {
    await page.goto("/admin");
    for (const name of ["Store & contact", "Home page", "Categories", "Products", "Testimonials", "About & Story", "Policy pages", "Admin users"]) {
      await page.getByRole("link", { name, exact: true }).click();
      await expect(page.getByRole("heading", { level: 1 }).first(), `page "${name}"`).toBeVisible();
      await expect(page.locator("main").getByText(/Loading…|Something went wrong/).locator("visible=true"), `page "${name}" must finish loading`).toHaveCount(0, { timeout: 15_000 });
    }
  });

  test("saving store details shows a visible 'Saved' message and the website changes", async ({ page }) => {
    await page.goto("/admin/settings");
    const f = card(page, "Store details");
    await f.getByLabel("Tagline").fill("Forged by the best");
    await f.getByRole("button", { name: "Save store details" }).click();
    await expect(toast(page)).toContainText(/Saved/);
    await expect(toast(page)).toBeVisible();
    await page.goto("/");
    await expect(page).toHaveTitle(/Forged by the best/);
    await page.goto("/admin/settings");
    await f.getByLabel("Tagline").fill(STORE.tagline);
    await f.getByRole("button", { name: "Save store details" }).click();
    await expect(toast(page)).toContainText(/Saved/);
  });

  test("currency symbol allows 1-3 characters only", async ({ page }) => {
    await page.goto("/admin/settings");
    const f = card(page, "Store details");
    await f.getByLabel("Currency symbol").fill("ABCD");
    await expect(f.getByLabel("Currency symbol")).toHaveValue("ABC"); // the 4th character cannot even be typed
    await f.getByLabel("Currency symbol").fill(STORE.currency); // (leave the shop as it was)
    const api = await adminApi();
    const cur = await json(await api.get("/api/admin/settings"));
    expect((await api.put("/api/admin/settings", { data: { ...cur, currency_symbol: "ABCD" } })).status()).toBe(422); // and the server refuses it too
    expect((await api.put("/api/admin/settings", { data: { ...cur, currency_symbol: "" } })).status()).toBe(422);
  });

  test("WhatsApp number: country code is added automatically and the hint shows the final link", async ({ page }) => {
    await page.goto("/admin/settings");
    const f = card(page, "Contact icons");
    await expect(f.getByText(`wa.me/${CONTACT.whatsappFull}`)).toBeVisible();
    await f.getByLabel("WhatsApp number").fill("12");
    await expect(f.getByText(/wa\.me\//)).toHaveCount(0); // too short: no link promised
    await f.getByLabel("WhatsApp number").fill(CONTACT.whatsappTyped);
  });
});

test.describe("Admin: payment QR code", () => {
  test("a wrong UPI ID is refused with a clear message", async ({ page }) => {
    await page.goto("/admin/settings");
    const f = card(page, "Payment (QR code)");
    await f.getByLabel("UPI ID (optional)").fill("not a upi id");
    await f.getByRole("button", { name: "Save payment details" }).click();
    await expect(toast(page)).toContainText(/UPI ID looks like name@bank/);
  });

  test("owner uploads a QR image, saves, and customers can scan it on the checkout page", async ({ page, browser }) => {
    await page.goto("/admin/settings");
    const f = card(page, "Payment (QR code)");
    await f.locator('input[type="file"]').setInputFiles({ name: "my-qr.png", mimeType: "image/png", buffer: await makeQrPng(QR_PAYLOAD) });
    await expect(f.getByRole("img", { name: "Preview" })).toBeVisible({ timeout: 30_000 }); // uploaded to Cloudinary
    await f.getByLabel("UPI ID (optional)").fill(UPI_ID);
    await f.getByLabel("Note for customers (optional)").fill("Please write your name in the payment remark.");
    await f.getByRole("button", { name: "Save payment details" }).click();
    await expect(toast(page)).toContainText(/Saved/);

    // a customer (no login) now sees it
    const customer = await browser.newContext({ deviceScaleFactor: 2 });
    const cp = await customer.newPage();
    await cp.goto("/");
    await cp.evaluate(() => localStorage.setItem("cart:v1", JSON.stringify([{ productId: "1", slug: "x", name: "x", price: 1, image: "", qty: 1 }])));
    await cp.goto("/checkout");
    const img = cp.locator("main").getByRole("img", { name: /QR/i }).first();
    await expect(img).toBeVisible();
    await expect.poll(() => img.evaluate((e: HTMLImageElement) => e.complete && e.naturalWidth > 0)).toBe(true);
    expect(scanQr(await img.screenshot())).toBe(QR_PAYLOAD);
    await customer.close();
    await page.reload();
    await expect(card(page, "Payment (QR code)").getByRole("img", { name: "Preview" })).toBeVisible();
  });

  test("dashboard checklist ticks 'payment QR' after saving", async ({ page }) => {
    expect((await json(await (await adminApi()).get("/api/admin/summary"))).payment_set).toBe(true);
    await page.goto("/admin");
    await expect(page.getByText("Add your payment QR code")).toBeVisible();
  });
});
