import { expect, test } from "@playwright/test";
import { CONTACT } from "../helpers/data";

test.describe("Contact page", () => {
  test("shows the owner's email, phone and WhatsApp link", async ({ page }) => {
    await page.goto("/contact");
    await expect(page.getByText(CONTACT.email).first()).toBeVisible();
    await expect(page.getByText(CONTACT.phoneTyped).first()).toBeVisible();
    await expect(page.getByRole("link", { name: /Chat on WhatsApp/ }).first()).toHaveAttribute("href", new RegExp(`wa\\.me/${CONTACT.whatsappFull}`));
  });

  test("the message form opens WhatsApp with the customer's name, phone and message", async ({ page }) => {
    await page.goto("/contact");
    await page.evaluate(() => { (window as any).__opened = []; window.open = ((u: string) => { (window as any).__opened.push(u); return null; }) as any; });
    await page.getByLabel("Name").fill("Ravi");
    await page.getByLabel("Phone").fill("9876500000");
    await page.getByLabel("Message").fill("I want a custom katana");
    await page.getByRole("button", { name: "Send on WhatsApp" }).click();
    const opened: string[] = await page.evaluate(() => (window as any).__opened);
    expect(opened[0]).toContain(`wa.me/${CONTACT.whatsappFull}`);
    const text = decodeURIComponent(opened[0].split("text=")[1]);
    expect(text).toContain("Ravi");
    expect(text).toContain("9876500000");
    expect(text).toContain("I want a custom katana");
    await expect(page.getByText(/WhatsApp is opening/)).toBeVisible();
  });

  test("an empty form is not submitted", async ({ page }) => {
    await page.goto("/contact");
    await page.evaluate(() => { (window as any).__opened = []; window.open = ((u: string) => { (window as any).__opened.push(u); return null; }) as any; });
    await page.getByRole("button", { name: "Send on WhatsApp" }).click();
    expect(await page.evaluate(() => (window as any).__opened)).toHaveLength(0);
  });
});
