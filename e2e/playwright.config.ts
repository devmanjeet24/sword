import { defineConfig, devices } from "@playwright/test";

// Everything runs against a throw-away copy of the shop: own database (SQLite), own ports (8011 / 3011).
// Uses your installed Google Chrome, so nothing extra is downloaded.
export default defineConfig({
  testDir: "./tests",
  timeout: 60_000,
  expect: { timeout: 10_000 },
  fullyParallel: false,
  workers: 1, // the tests share one database, so they run one after another
  retries: 1, // pictures come from Cloudinary (internet), so one retry covers a slow moment
  reporter: [["list"], ["html", { open: "never" }]],
  globalSetup: "./helpers/global-setup.ts",
  globalTeardown: "./helpers/global-teardown.ts",
  use: {
    baseURL: "http://127.0.0.1:3011",
    channel: "chrome",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    acceptDownloads: false,
  },
  webServer: [
    { command: "bash scripts/serve-backend.sh", url: "http://127.0.0.1:8011/api/public/health", timeout: 120_000, reuseExistingServer: false },
    { command: "bash scripts/serve-frontend.sh", url: "http://127.0.0.1:3011/login", timeout: 600_000, reuseExistingServer: false },
  ],
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"], channel: "chrome", viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2 } },
    // The customer journey again on a phone (this is how most customers pay).
    { name: "mobile", testMatch: /(cart|checkout-payment-qr|storefront)\.spec\.ts/, use: { ...devices["Pixel 7"], channel: "chrome" } },
  ],
});
