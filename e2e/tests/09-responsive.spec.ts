import { expect, test } from "@playwright/test";
import { PRODUCTS } from "../helpers/data";

// No page may scroll sideways on a phone / tablet / laptop.
const WIDTHS = [360, 390, 768, 1280];
const PUBLIC = ["/", "/products", `/product/${PRODUCTS.katana.slug}`, "/category/katana-swords", "/about", "/contact", "/checkout", "/login"];
const ADMIN = ["/admin", "/admin/settings", "/admin/products", "/admin/products/new", "/admin/categories", "/admin/home", "/admin/testimonials", "/admin/policies", "/admin/users"];

for (const w of WIDTHS) {
  test.describe(`width ${w}px`, () => {
    test.use({ viewport: { width: w, height: 800 } });

    test("public pages have no sideways scrolling", async ({ page }) => {
      await page.goto("/");
      await page.evaluate(() => localStorage.setItem("cart:v1", JSON.stringify([{ productId: "1", slug: "x", name: "A product with quite a long name to wrap", price: 1234, image: "", qty: 2 }])));
      for (const p of PUBLIC) {
        await page.goto(p);
        await page.waitForLoadState("networkidle");
        const [sw, cw] = await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth]);
        expect(sw, `${p} at ${w}px`).toBeLessThanOrEqual(cw);
      }
    });

    test.describe("admin pages", () => {
      test.use({ storageState: ".tmp/admin.json" });
      test("have no sideways scrolling", async ({ page }) => {
        for (const p of ADMIN) {
          await page.goto(p);
          await expect(page.getByText("Loading…")).toHaveCount(0, { timeout: 15_000 });
          const [sw, cw] = await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth]);
          expect(sw, `${p} at ${w}px`).toBeLessThanOrEqual(cw);
        }
      });
    });
  });
}
