import { expect, test, type Page } from "@playwright/test";
import { PRODUCTS, addToCartBtn, rupees } from "../helpers/data";

const cartButton = (page: Page) => page.getByRole("button", { name: /Open cart/ });
const addFromProductPage = async (page: Page, slug: string, extraClicks = 0) => {
  await page.goto(`/product/${slug}`);
  for (let i = 0; i < extraClicks; i++) await page.getByRole("button", { name: "Increase quantity" }).click();
  await addToCartBtn(page).click();
};

test.describe("Shopping cart", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
    await page.evaluate(() => localStorage.clear());
  });

  test("starts empty", async ({ page }) => {
    await page.goto("/");
    await cartButton(page).click();
    await expect(page.getByRole("dialog", { name: "Shopping cart" })).toContainText(/empty/i);
  });

  test("add a product: badge, drawer line and subtotal use the discounted price", async ({ page }) => {
    await addFromProductPage(page, PRODUCTS.katana.slug);
    await expect(cartButton(page)).toHaveAttribute("aria-label", /1 item/);
    await cartButton(page).click();
    const drawer = page.getByRole("dialog", { name: "Shopping cart" });
    await expect(drawer).toContainText(PRODUCTS.katana.name);
    await expect(drawer).toContainText(rupees(PRODUCTS.katana.discount));
  });

  test("quantity can be changed, and totals follow", async ({ page }) => {
    await addFromProductPage(page, PRODUCTS.dagger.slug, 1); // 2 daggers
    await cartButton(page).click();
    const drawer = page.getByRole("dialog", { name: "Shopping cart" });
    await expect(drawer).toContainText(rupees(PRODUCTS.dagger.price * 2));
    await drawer.getByRole("button", { name: `Increase quantity of ${PRODUCTS.dagger.name}` }).click();
    await expect(drawer).toContainText(rupees(PRODUCTS.dagger.price * 3));
    await drawer.getByRole("button", { name: `Decrease quantity of ${PRODUCTS.dagger.name}` }).click();
    await expect(drawer).toContainText(rupees(PRODUCTS.dagger.price * 2));
  });

  test("two different products add up, and one can be removed", async ({ page }) => {
    await addFromProductPage(page, PRODUCTS.dagger.slug);
    await addFromProductPage(page, PRODUCTS.plain.slug);
    await cartButton(page).click();
    const drawer = page.getByRole("dialog", { name: "Shopping cart" });
    await expect(drawer).toContainText(rupees(PRODUCTS.dagger.price + PRODUCTS.plain.price));
    await drawer.getByRole("button", { name: `Remove ${PRODUCTS.dagger.name}` }).click();
    await expect(drawer).not.toContainText(PRODUCTS.dagger.name);
    await expect(drawer).toContainText(rupees(PRODUCTS.plain.price));
  });

  test("the cart is remembered after a page reload", async ({ page }) => {
    await addFromProductPage(page, PRODUCTS.plain.slug);
    await page.reload();
    await expect(cartButton(page)).toHaveAttribute("aria-label", /1 item/);
  });

  test("garbage in browser storage does not break the site", async ({ page }) => {
    await page.goto("/");
    await page.evaluate(() => localStorage.setItem("cart:v1", "{not json"));
    await page.reload();
    await expect(cartButton(page)).toBeVisible();
    await page.evaluate(() => localStorage.setItem("cart:v1", JSON.stringify([{ foo: 1 }, null, "x"])));
    await page.reload();
    await expect(cartButton(page)).toHaveAttribute("aria-label", /0 items|Open cart$/);
  });

  test("Checkout button in the drawer opens the payment page", async ({ page }) => {
    await addFromProductPage(page, PRODUCTS.plain.slug);
    await cartButton(page).click();
    await page.getByRole("dialog", { name: "Shopping cart" }).getByRole("link", { name: "Checkout" }).click();
    await expect(page).toHaveURL(/\/checkout$/);
    await expect(page.getByRole("heading", { name: "Checkout", level: 1 })).toBeVisible();
  });
});
