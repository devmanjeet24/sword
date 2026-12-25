import { expect, test, type Page } from "@playwright/test";
import { adminApi, anonApi, json } from "../helpers/api";
import { ADMIN } from "../helpers/data";
import { makeColourPng } from "../helpers/images";

test.use({ storageState: ".tmp/admin.json" });
test.beforeEach(({ page }) => { page.on("dialog", (d) => d.accept()); });
const toast = (page: Page) => page.locator(".adm-toast");

test.describe("Admin: home page content, testimonials, About, policies", () => {
  test("a banner that is switched off disappears from the home page", async ({ page }) => {
    const api = await adminApi();
    const up = await api.post("/api/admin/upload?folder=banners", { multipart: { file: { name: "b.png", mimeType: "image/png", buffer: makeColourPng(1600, 700, [90, 20, 20]) } } });
    const img = (await up.json()).url;
    const b = await json(await api.post("/api/admin/banners", { data: { image_url: img, heading: "Temporary banner", button_text: "Go", button_link: "/products", is_active: true } }));
    await page.goto("/");
    await expect(page.getByRole("heading", { name: "Temporary banner" })).toBeAttached();
    await api.put(`/api/admin/banners/${b.id}`, { data: { ...b, is_active: false } });
    await page.goto("/");
    await expect(page.getByRole("heading", { name: "Temporary banner" })).toHaveCount(0);
    await api.delete(`/api/admin/banners/${b.id}`);
  });

  test("banner links must be safe (no javascript:)", async () => {
    const api = await adminApi();
    expect((await api.post("/api/admin/banners", { data: { heading: "x", button_link: "javascript:alert(1)" } })).status()).toBe(422);
  });

  test("home page section text can be edited and shows on the website", async ({ page }) => {
    const api = await adminApi();
    const cur = await json(await api.get("/api/admin/home-sections"));
    const feat = cur.find((s: any) => s.key === "featured");
    const { id, key, ...rest } = feat;
    await api.put("/api/admin/home-sections/featured", { data: { ...rest, title: "Our Best Blades", is_visible: true } });
    await page.goto("/");
    await expect(page.getByRole("heading", { name: "Our Best Blades" })).toBeVisible();
  });

  test("testimonial: add through the screen, visible to customers, then hidden", async ({ page }) => {
    await page.goto("/admin/testimonials");
    await page.getByRole("button", { name: "+ New testimonial" }).click();
    await page.getByLabel("Customer name").fill("Meera Shah");
    await page.getByLabel("City (optional)").fill("Pune");
    await page.getByLabel("Review").fill("Beautiful craftsmanship, E2E approved.");
    await page.getByRole("button", { name: "Save testimonial" }).click();
    await expect(toast(page)).toContainText(/Saved|Added|Created/);
    await page.goto("/");
    await expect(page.getByText("Beautiful craftsmanship, E2E approved.")).toBeVisible();
    await page.goto("/admin/testimonials");
    await page.getByText("Meera Shah").first().locator("xpath=ancestor::*[.//button[normalize-space()='Delete']][1]").getByRole("button", { name: "Delete" }).click();
    await expect(toast(page)).toContainText(/Deleted/);
    await page.goto("/");
    await expect(page.getByText("Beautiful craftsmanship, E2E approved.")).toHaveCount(0);
  });

  test("About page: edit text in the editor and see it on the website", async ({ page }) => {
    await page.goto("/admin/about");
    await expect(page.getByLabel("Page title").first()).toBeVisible();
    const editor = page.locator(".ProseMirror").first();
    await editor.click();
    await page.keyboard.press("ControlOrMeta+A");
    await page.keyboard.type("Our workshop was founded by hand and fire.");
    await page.getByRole("button", { name: "Save page" }).first().click();
    await expect(toast(page)).toContainText(/Saved/);
    await page.goto("/about");
    await expect(page.getByText("Our workshop was founded by hand and fire.")).toBeVisible();
    await (await adminApi()).put("/api/admin/about/about", { data: { title: "About Us", intro: "Who we are", body_html: "<p>We make swords by hand.</p>", image_url: "" } }); // put the original text back
  });

  test("Policy page: write the shipping policy, it becomes public; empty it, it hides again", async ({ page }) => {
    await page.goto("/admin/policies");
    await page.getByRole("button", { name: /Shipping/ }).first().click().catch(async () => page.getByText("Shipping Policy").first().click());
    const editor = page.locator(".ProseMirror").first();
    await page.waitForLoadState("networkidle"); // let the editor receive the saved policy first
    // the editor fills itself with the saved policy right after loading and can swallow the first keystrokes: retry until the text sticks
    await expect(async () => {
      await editor.click();
      await editor.fill("We ship within 3 days across India.");
      await expect(editor).toHaveText("We ship within 3 days across India.", { timeout: 1500 });
    }).toPass({ timeout: 15_000 });
    await page.getByRole("button", { name: "Save policy" }).click();
    await expect(toast(page)).toContainText(/Saved/);
    await page.goto("/shipping-policy");
    await expect(page.getByText("We ship within 3 days across India.")).toBeVisible();
    const api = await adminApi();
    await api.put("/api/admin/policies/shipping-policy", { data: { title: "Shipping Policy", content_html: "" } });
  });

  test("dangerous HTML typed into a page is cleaned before customers see it (no scripts)", async ({ page }) => {
    const api = await adminApi();
    const evil = `<p>Hello</p><script>window.__pwned=1</script><img src=x onerror="window.__pwned=1"><a href="javascript:window.__pwned=1">click</a><iframe src="https://evil.example"></iframe>`;
    expect((await api.put("/api/admin/policies/privacy-policy", { data: { title: "Privacy Policy", content_html: evil } })).ok()).toBe(true);
    const stored = await json(await api.get("/api/admin/policies/privacy-policy"));
    expect(stored.content_html).toContain("Hello");
    expect(stored.content_html).not.toMatch(/<script|onerror|javascript:|<iframe/i);
    await page.goto("/privacy-policy");
    await expect(page.getByText("Hello", { exact: true })).toBeVisible();
    expect(await page.evaluate(() => (window as any).__pwned)).toBeUndefined();
    await api.put("/api/admin/policies/privacy-policy", { data: { title: "Privacy Policy", content_html: "" } });
  });

  test("unknown About / Policy names are refused", async () => {
    const api = await adminApi();
    expect((await api.get("/api/admin/policies/not-a-policy")).status()).toBe(404);
    expect((await api.put("/api/admin/about/nothing", { data: { title: "x" } })).status()).toBe(404);
  });
});

test.describe.serial("Admin users", () => {
  const NEW = { email: "second-admin@example.com", password: "Second-Admin-Pass-1" };

  test("add a second admin, who can log in", async ({ page }) => {
    await page.goto("/admin/users");
    const form = page.locator("form", { has: page.getByRole("heading", { name: "Add a new admin" }) });
    await form.getByLabel("Email").fill(NEW.email);
    await form.getByLabel("Password").fill(NEW.password);
    await form.getByRole("button", { name: "Add admin" }).click();
    await expect(toast(page)).toContainText(/added|created|saved/i);
    await expect(page.getByRole("cell", { name: NEW.email })).toBeVisible();
    const anon = await anonApi();
    expect((await anon.post("/api/auth/login", { data: NEW })).status()).toBe(200);
  });

  test("a weak password is refused when adding an admin", async () => {
    const api = await adminApi();
    expect((await api.post("/api/admin/users", { data: { email: "weak@example.com", password: "short" } })).status()).toBe(422);
    expect((await api.post("/api/admin/users", { data: { email: NEW.email, password: "Another-Long-Pass-1" } })).status()).toBeGreaterThanOrEqual(400); // duplicate
  });

  test("the second admin can change their own password on screen", async ({ browser }) => {
    const ctx = await browser.newContext();
    const p = await ctx.newPage();
    await p.goto("/login");
    await p.getByLabel("Email").fill(NEW.email);
    await p.getByLabel("Password").fill(NEW.password);
    await p.getByRole("button", { name: "Sign in" }).click();
    await expect(p).toHaveURL(/\/admin$/);
    await p.goto("/admin/users");
    const form = p.locator("form", { has: p.getByRole("heading", { name: "Change my password" }) });
    await form.getByLabel("Current password").fill("wrong-current-pass");
    await form.getByLabel("New password", { exact: true }).fill("Brand-New-Pass-77");
    await form.getByLabel("New password again").fill("Brand-New-Pass-77");
    await form.getByRole("button", { name: "Change password" }).click();
    await expect(p.locator(".adm-toast")).toContainText(/incorrect|wrong|current/i);
    await form.getByLabel("Current password").fill(NEW.password);
    await form.getByRole("button", { name: "Change password" }).click();
    await expect(p.locator(".adm-toast")).toContainText(/changed|saved|updated/i);
    await ctx.close();
    const anon = await anonApi();
    expect((await anon.post("/api/auth/login", { data: NEW })).status()).toBe(401);
    expect((await anon.post("/api/auth/login", { data: { email: NEW.email, password: "Brand-New-Pass-77" } })).status()).toBe(200);
    NEW.password = "Brand-New-Pass-77";
  });

  test("a deactivated admin can no longer log in", async ({ page }) => {
    await page.goto("/admin/users");
    const row = page.locator("tr", { hasText: NEW.email });
    await row.getByRole("button", { name: /Deactivate/ }).click();
    await expect(row).toContainText(/Inactive|Disabled|Deactivated/i);
    const anon = await anonApi();
    expect((await anon.post("/api/auth/login", { data: NEW })).status()).toBe(401);
    await row.getByRole("button", { name: /Activate/ }).click();
    await expect(row).toContainText(/Active/);
    expect((await (await anonApi()).post("/api/auth/login", { data: NEW })).status()).toBe(200);
  });

  test("the main admin can still log in", async () => { await adminApi(ADMIN); });
});
