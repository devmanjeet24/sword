import { expect, test, type Page } from "@playwright/test";
import { adminApi, json } from "../helpers/api";
import { makeColourPng } from "../helpers/images";
import { rupees } from "../helpers/data";

test.use({ storageState: ".tmp/admin.json" });
test.beforeEach(({ page }) => { page.on("dialog", (d) => d.accept()); }); // "Delete … ?" confirmations

const toast = (page: Page) => page.locator(".adm-toast");
const NEW_CAT = "E2E Spears";
const NEW_PRODUCT = "E2E Long Spear";

test.describe.serial("Admin: categories and products (through the screen, like the owner)", () => {
  test("create a category", async ({ page }) => {
    await page.goto("/admin/categories");
    await page.getByRole("button", { name: "+ New category" }).click();
    await page.getByLabel("Name").fill(NEW_CAT);
    await page.getByLabel("Short description (optional)").fill("Long reach weapons");
    await page.getByRole("button", { name: "Save category" }).click();
    await expect(toast(page)).toContainText(/Saved|Added|Created/);
    await expect(page.getByText(NEW_CAT)).toBeVisible();
  });

  test("create a product with a photo, a discount and highlights", async ({ page }) => {
    await page.goto("/admin/products/new");
    await page.getByLabel("Product name").fill(NEW_PRODUCT);
    await page.getByLabel("Category").selectOption({ label: NEW_CAT });
    await page.getByLabel(/^Price/).fill("2500");
    await page.getByLabel("Discounted price (optional)").fill("2000");
    await page.getByLabel("Description").fill("A very long spear.");
    await page.getByLabel("Highlights (optional)").fill("Ash wood shaft\nSteel tip");
    await page.locator('input[type="file"]').setInputFiles({ name: "spear.png", mimeType: "image/png", buffer: makeColourPng(1600, 1200) });
    await expect(page.locator(".adm-img img, img[alt*='image' i]").first()).toBeVisible({ timeout: 30_000 });
    await page.getByRole("button", { name: "Save product" }).click();
    await expect(toast(page)).toContainText(/Saved|Created|Added/);
  });

  test("the new product is on the website straight away, with sale price and highlights", async ({ page }) => {
    await page.goto("/products");
    await expect(page.getByText(NEW_PRODUCT).first()).toBeVisible();
    await page.getByRole("link", { name: new RegExp(NEW_PRODUCT) }).first().click();
    await expect(page.getByRole("heading", { name: NEW_PRODUCT, level: 1 })).toBeVisible();
    await expect(page.getByText(rupees(2000)).first()).toBeVisible();
    await expect(page.getByText("Steel tip")).toBeVisible();
  });

  test("the product appears in the admin list and can be found with search", async ({ page }) => {
    await page.goto("/admin/products");
    await page.getByLabel("Search products").fill("long spear");
    await expect(page.getByText(NEW_PRODUCT)).toBeVisible();
    await page.getByLabel("Search products").fill("zzzz-nothing");
    await expect(page.getByText(NEW_PRODUCT)).toHaveCount(0);
  });

  test("switching 'Show on website' off hides the product from customers", async ({ page }) => {
    await page.goto("/admin/products");
    await page.getByLabel("Search products").fill(NEW_PRODUCT);
    await page.getByRole("link", { name: "Edit" }).first().click();
    await page.getByLabel("Show on website").uncheck({ force: true });
    await page.getByRole("button", { name: "Save product" }).click();
    await expect(toast(page)).toContainText(/Saved/);
    await page.goto("/products");
    await expect(page.getByText(NEW_PRODUCT)).toHaveCount(0);
    expect((await page.goto("/product/e2e-long-spear"))?.status()).toBeLessThan(500);
    await expect(page.locator('meta[name="robots"]').first()).toHaveAttribute("content", /noindex/);
  });

  test("delete the product and the category", async ({ page }) => {
    await page.goto("/admin/products");
    await page.getByLabel("Search products").fill(NEW_PRODUCT);
    await page.getByRole("button", { name: "Delete" }).first().click();
    await expect(toast(page)).toContainText(/Deleted/);
    await expect(page.getByText(NEW_PRODUCT)).toHaveCount(0);
    await page.goto("/admin/categories");
    await page.getByText(NEW_CAT, { exact: true }).locator("xpath=ancestor::*[.//button[normalize-space()='Delete']][1]").getByRole("button", { name: "Delete" }).click();
    await expect(toast(page)).toContainText(/Deleted/);
    await expect(page.getByText(NEW_CAT)).toHaveCount(0);
  });
});

test.describe("Admin API: bad input is refused (never a crash)", () => {
  test("products", async () => {
    const api = await adminApi();
    const base = { name: "Bad", price: 100, description: "", features: [], images: [] };
    const post = async (over: object) => (await api.post("/api/admin/products", { data: { ...base, ...over } })).status();
    expect(await post({ price: 0 })).toBe(422);
    expect(await post({ price: -5 })).toBe(422);
    expect(await post({ name: "" })).toBe(422);
    expect(await post({ slug: "Bad Slug!" })).toBe(422);
    expect(await post({ images: ["javascript:alert(1)"] })).toBe(422);
    expect(await post({ images: ["http://insecure.example.com/a.png"] })).toBe(422);
    expect(await post({ unknownField: 1 })).toBe(422);
    expect(await post({ category_id: 987654 })).toBeGreaterThanOrEqual(400);
    // a second product wanting an existing web address is NOT allowed to take over the first one: it gets its own address
    const dup = await api.post("/api/admin/products", { data: { ...base, name: "Dup", slug: "samurai-katana" } });
    if (dup.ok()) {
      const made = await json(dup);
      expect(made.slug).not.toBe("samurai-katana");
      await api.delete(`/api/admin/products/${made.id}`);
    }
    const orig = (await json<any[]>(await api.get("/api/admin/products"))).filter((p) => p.slug === "samurai-katana");
    expect(orig).toHaveLength(1);
    expect(orig[0].name).toBe("Samurai Katana");
    expect((await api.get("/api/admin/products/987654")).status()).toBe(404);
    expect((await api.delete("/api/admin/products/987654")).status()).toBe(404);
  });

  test("category with a duplicate or invalid name/slug", async () => {
    const api = await adminApi();
    expect((await api.post("/api/admin/categories", { data: { name: "" } })).status()).toBe(422);
    expect((await api.post("/api/admin/categories", { data: { name: "X", slug: "Not A Slug" } })).status()).toBe(422);
    const r = await api.post("/api/admin/categories", { data: { name: "Daggers" } });
    if (r.ok()) {
      const made = await json(r);
      expect(made.slug).not.toBe("daggers"); // never takes over the existing address
      await api.delete(`/api/admin/categories/${made.id}`);
    }
    const list = await json<any[]>(await api.get("/api/admin/categories"));
    expect(list.filter((c) => c.slug === "daggers")).toHaveLength(1);
  });
});
