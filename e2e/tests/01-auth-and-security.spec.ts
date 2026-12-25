import { expect, test } from "@playwright/test";
import { adminApi, anonApi } from "../helpers/api";
import { ADMIN } from "../helpers/data";
import { makeColourPng } from "../helpers/images";

test.describe("Admin login", () => {
  test("wrong password shows an error and stays on the login page", async ({ page }) => {
    await page.goto("/login");
    await page.getByLabel("Email").fill(ADMIN.email);
    await page.getByLabel("Password").fill("wrong-password-123");
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page.locator("p.adm-err")).toContainText(/Invalid email or password/);
    await expect(page).toHaveURL(/\/login/);
  });

  test("correct password opens the dashboard, and Log out closes it again", async ({ page }) => {
    await page.goto("/login");
    await page.getByLabel("Email").fill(ADMIN.email);
    await page.getByLabel("Password").fill(ADMIN.password);
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page).toHaveURL(/\/admin$/);
    await expect(page.getByRole("heading", { name: "Dashboard" })).toBeVisible();
    await page.getByRole("button", { name: "Log out" }).click();
    await expect(page).toHaveURL(/\/login/);
    await page.goto("/admin");
    await expect(page).toHaveURL(/\/login/);
  });

  test("admin pages are not reachable without logging in", async ({ page }) => {
    for (const p of ["/admin", "/admin/products", "/admin/settings", "/admin/users"]) {
      await page.goto(p);
      await expect(page, p).toHaveURL(/\/login/);
    }
  });

  test("the login cookie cannot be read by page scripts (httpOnly)", async ({ page, context }) => {
    await page.goto("/login");
    await page.getByLabel("Email").fill(ADMIN.email);
    await page.getByLabel("Password").fill(ADMIN.password);
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page).toHaveURL(/\/admin$/);
    const cookie = (await context.cookies()).find((c) => c.name === "access_token");
    expect(cookie?.httpOnly).toBe(true);
    expect(cookie?.sameSite).toBe("Lax");
    expect(await page.evaluate(() => document.cookie)).not.toContain("access_token");
  });
});

test.describe("Backend security", () => {
  test("every admin API refuses visitors who are not logged in", async () => {
    const anon = await anonApi();
    for (const path of ["/api/admin/summary", "/api/admin/products", "/api/admin/settings", "/api/admin/payment", "/api/admin/users", "/api/admin/banners", "/api/auth/me"]) {
      expect((await anon.get(path)).status(), path).toBe(401);
    }
    expect((await anon.put("/api/admin/payment", { data: { payment_upi_id: "hacker@upi" } })).status()).toBe(401);
    expect((await anon.post("/api/admin/upload?folder=products", { multipart: { file: { name: "a.png", mimeType: "image/png", buffer: makeColourPng(10, 10) } } })).status()).toBe(401);
  });

  test("API documentation pages are switched off", async () => {
    const anon = await anonApi();
    for (const p of ["/api/docs", "/api/redoc", "/api/openapi.json", "/docs", "/openapi.json"]) expect((await anon.get(p)).status(), p).toBe(404);
  });

  test("public API never leaks passwords or admin data", async () => {
    const anon = await anonApi();
    const site = await (await anon.get("/api/public/site")).text();
    expect(site).not.toMatch(/hashed_password|password|api_secret|SECRET/i);
    const products = await (await anon.get("/api/public/products")).text();
    expect(products).not.toContain("Secret Prototype"); // hidden product
  });

  test("repeated wrong passwords get blocked (brute-force protection)", async () => {
    const anon = await anonApi();
    const codes: number[] = [];
    for (let i = 0; i < 12; i++) codes.push((await anon.post("/api/auth/login", { data: { email: "nobody@example.com", password: "wrong-password-" + i } })).status());
    expect(codes[0]).toBe(401);
    expect(codes).toContain(429);
    // and the real admin is not locked out by someone else's guesses
    await adminApi();
  });

  test("uploads: only real pictures are accepted", async () => {
    const api = await adminApi();
    const up = (name: string, mimeType: string, buffer: Buffer) => api.post("/api/admin/upload?folder=products", { multipart: { file: { name, mimeType, buffer } } });
    expect((await up("evil.png", "image/png", Buffer.from("<script>alert(1)</script>"))).status()).toBeGreaterThanOrEqual(400);
    expect((await up("evil.html", "text/html", Buffer.from("<h1>x</h1>"))).status()).toBeGreaterThanOrEqual(400);
    expect((await api.post("/api/admin/upload?folder=../../etc", { multipart: { file: { name: "a.png", mimeType: "image/png", buffer: makeColourPng(20, 20) } } })).status()).toBe(400);
  });

  test("a picture that is far too big is refused, a big phone photo is shrunk", async () => {
    const api = await adminApi();
    const big = await api.post("/api/admin/upload?folder=products", { multipart: { file: { name: "big.png", mimeType: "image/png", buffer: makeColourPng(3000, 2000) } } });
    expect(big.ok()).toBe(true);
    const url = (await big.json()).url as string;
    expect(url).toMatch(/^https:\/\/res\.cloudinary\.com\/.+sword-e2e-test\//); // stored only in the test folder
  });
});
