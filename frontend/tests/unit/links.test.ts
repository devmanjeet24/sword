import { describe, expect, it } from "vitest";
import { fullNumber, telLink, whatsappLink, type SiteData } from "@/lib/site";

const contact = (o: Partial<SiteData["contact"]> = {}): SiteData["contact"] => ({ phone: "", phone_tel: "", whatsapp: "", whatsapp_message: "", email: "", ...o });

describe("whatsappLink", () => {
  it("is empty when no WhatsApp number is set", () => {
    expect(whatsappLink(contact())).toBe("");
    expect(whatsappLink(contact(), "Hello")).toBe("");
  });

  it("links to wa.me with the number", () => {
    expect(whatsappLink(contact({ whatsapp: "919876543210" }))).toBe("https://wa.me/919876543210");
  });

  it("cleans a number that has spaces or a plus", () => {
    expect(whatsappLink(contact({ whatsapp: "+91 98765-43210" }))).toBe("https://wa.me/919876543210");
  });

  it("uses the owner's ready-made message when none is given", () => {
    expect(whatsappLink(contact({ whatsapp: "911234567890", whatsapp_message: "Hi there" }))).toBe("https://wa.me/911234567890?text=Hi%20there");
  });

  it("a given message wins over the ready-made one", () => {
    expect(whatsappLink(contact({ whatsapp: "911234567890", whatsapp_message: "Hi" }), "Order please")).toBe("https://wa.me/911234567890?text=Order%20please");
  });

  it("encodes special characters, new lines, rupee sign and non-latin text", () => {
    const url = whatsappLink(contact({ whatsapp: "911234567890" }), "Name: A&B\nTotal ₹1,200 = ok? #1 नमस्ते");
    const text = new URL(url).searchParams.get("text");
    expect(text).toBe("Name: A&B\nTotal ₹1,200 = ok? #1 नमस्ते");
    expect(url).not.toContain(" ");
    expect(url).not.toContain("\n");
    expect(url.split("?")).toHaveLength(2); // the & and # did not break the query
  });

  it("an empty message gives no ?text= part", () => {
    expect(whatsappLink(contact({ whatsapp: "911234567890" }), "")).toBe("https://wa.me/911234567890");
  });

  it("a message with a product name and page address survives intact", () => {
    const msg = "Hi, I want Samurai Katana https://shop.example/product/samurai-katana";
    const url = whatsappLink(contact({ whatsapp: "911234567890" }), msg);
    expect(new URL(url).searchParams.get("text")).toBe(msg);
  });
});

describe("telLink", () => {
  it("is empty without a phone number", () => {
    expect(telLink(contact())).toBe("");
  });

  it("builds a tel: link from the number the API prepared", () => {
    expect(telLink(contact({ phone_tel: "+919876543211" }))).toBe("tel:+919876543211");
  });

  it("removes spaces and dashes but keeps the plus", () => {
    expect(telLink(contact({ phone_tel: "+91 98765-43211" }))).toBe("tel:+919876543211");
  });

  it("garbage with no digits gives no link", () => {
    expect(telLink(contact({ phone_tel: "call us" }))).toBe("");
  });
});

// The admin panel previews the number with this function; the server uses the same rules (backend/app/services/phone.py).
describe("fullNumber (same rules as the server)", () => {
  it.each([
    ["98765 43210", "91", "919876543210"],
    ["098765 43210", "91", "919876543210"],
    ["98765-43210", "91", "919876543210"],
    ["+91 98765 43210", "91", "919876543210"],
    ["0091 98765 43210", "91", "919876543210"],
    ["919876543210", "91", "919876543210"],
    ["+1 415 555 0132", "91", "14155550132"],
    ["4155550132", "1", "14155550132"],
    ["4155550132", "+44", "444155550132"],
    ["4155550132", "", "914155550132"],
    ["", "91", ""],
    ["   ", "91", ""],
    ["abc", "91", ""],
  ])("%s (country %s) -> %s", (raw, cc, expected) => {
    expect(fullNumber(raw, cc)).toBe(expected);
  });

  it("defaults to India", () => {
    expect(fullNumber("9876543210")).toBe("919876543210");
  });
});
