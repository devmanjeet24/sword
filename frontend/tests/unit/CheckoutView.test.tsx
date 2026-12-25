import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import CheckoutView from "@/components/site/CheckoutView";
import { api } from "@/lib/api";
import { cartLine, makeProduct, makeSite, renderWithProviders, seedCart } from "./helpers";

vi.mock("@/lib/api", () => ({ api: vi.fn() }));

const payment = { qr_url: "https://res.cloudinary.com/demo/qr.webp", upi_id: "shop@okaxis", note: "Write your name in the remark." };
const site = (over = {}) => makeSite({ store: { name: "Sword Co" }, contact: { whatsapp: "919876543210" }, payment, ...over });
const live = (...p: ReturnType<typeof makeProduct>[]) => vi.mocked(api).mockResolvedValue(p);
const show = (s = site()) => renderWithProviders(<CheckoutView />, { site: s });

const katana = makeProduct({ id: 1, name: "Katana", price: 1200, original_price: 1500 });
const dagger = makeProduct({ id: 2, name: "Dagger", slug: "dagger", price: 700 });

beforeEach(() => { vi.mocked(api).mockReset(); });

describe("Checkout: before there is anything to pay", () => {
  it("empty cart: friendly message and a link to the products", async () => {
    live(katana);
    show();
    expect(await screen.findByText("Your cart is empty.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Browse products" })).toHaveAttribute("href", "/products");
    expect(screen.queryByRole("img", { name: /QR/ })).not.toBeInTheDocument();
  });
});

describe("Checkout: order and total", () => {
  beforeEach(() => {
    seedCart([cartLine({ productId: "1", name: "Katana", price: 1200, qty: 2 }), cartLine({ productId: "2", slug: "dagger", name: "Dagger", price: 700, qty: 1 })]);
    live(katana, dagger);
  });

  it("lists each line and the total", async () => {
    show();
    expect(await screen.findByText("2 × ₹1,200")).toBeInTheDocument();
    expect(screen.getByText("1 × ₹700")).toBeInTheDocument();
    expect(screen.getByText("Total to pay").parentElement).toHaveTextContent("₹3,100");
    expect(screen.getByText("Amount to pay").parentElement).toHaveTextContent("₹3,100");
  });

  it("checks today's prices with the shop", async () => {
    show();
    await screen.findByText("Total to pay");
    expect(api).toHaveBeenCalledWith("/public/products");
  });
});

describe("Checkout: the cart is checked against the shop's current data", () => {
  it("a changed price is corrected and flagged; the total uses today's price", async () => {
    seedCart([cartLine({ productId: "1", name: "Katana", price: 999, qty: 1 })]);
    live(katana);
    show();
    expect(await screen.findByText("Price updated")).toBeInTheDocument();
    expect(screen.getByText("Total to pay").parentElement).toHaveTextContent("₹1,200");
    expect(screen.getByText(/Some prices changed/)).toBeInTheDocument();
  });

  it("a product that no longer exists is shown but not charged", async () => {
    seedCart([cartLine({ productId: "1", name: "Katana", price: 1200 }), cartLine({ productId: "99", name: "Ghost", price: 500 })]);
    live(katana);
    show();
    expect(await screen.findByText("No longer available")).toBeInTheDocument();
    expect(screen.getByText("Total to pay").parentElement).toHaveTextContent("₹1,200");
    expect(screen.getByText(/1 item\(s\) can no longer be ordered/)).toBeInTheDocument();
  });

  it("a sold-out product is not charged", async () => {
    seedCart([cartLine({ productId: "2", name: "Dagger", price: 700 })]);
    live({ ...dagger, in_stock: false });
    show();
    expect(await screen.findByText("Out of stock")).toBeInTheDocument();
    expect(screen.getByText("There is nothing to pay for right now.")).toBeInTheDocument();
    expect(screen.queryByRole("img", { name: /QR/ })).not.toBeInTheDocument();
  });

  it("if the price check cannot be done, the saved prices are used and the customer is told", async () => {
    seedCart([cartLine({ productId: "1", name: "Katana", price: 1200 })]);
    vi.mocked(api).mockRejectedValue(new Error("offline"));
    show();
    expect(await screen.findByText(/could not double-check the latest prices/)).toBeInTheDocument();
    expect(screen.getByText("Total to pay").parentElement).toHaveTextContent("₹1,200");
  });
});

describe("Checkout: paying with the shop's QR code", () => {
  beforeEach(() => {
    seedCart([cartLine({ productId: "1", name: "Katana", price: 1200, qty: 2 })]);
    live(katana);
  });

  it("shows the owner's QR picture, the steps, the UPI ID and the owner's note", async () => {
    show();
    const qr = await screen.findByRole("img", { name: "Payment QR code of Sword Co" });
    expect(qr).toHaveAttribute("src", payment.qr_url);
    expect(screen.getByText(/scan this QR code/)).toBeInTheDocument();
    expect(screen.getByText("shop@okaxis")).toBeInTheDocument();
    expect(screen.getByText("Write your name in the remark.")).toBeInTheDocument();
  });

  it("builds the 'pay in my UPI app' link with the exact amount to two decimals", async () => {
    show();
    const link = await screen.findByRole("link", { name: /Pay in my UPI app/ });
    const url = new URL(link.getAttribute("href")!);
    expect(url.protocol).toBe("upi:");
    expect(url.searchParams.get("pa")).toBe("shop@okaxis");
    expect(url.searchParams.get("pn")).toBe("Sword Co");
    expect(url.searchParams.get("am")).toBe("2400.00");
    expect(url.searchParams.get("cu")).toBe("INR");
    expect(url.searchParams.get("tn")).toBe("Order");
  });

  it("the UPI link uses today's total, not the old cart price", async () => {
    seedCart([cartLine({ productId: "1", name: "Katana", price: 1, qty: 3 })]);
    show();
    const link = await screen.findByRole("link", { name: /Pay in my UPI app/ });
    expect(new URL(link.getAttribute("href")!).searchParams.get("am")).toBe("3600.00");
  });

  it("special characters in the UPI ID or shop name cannot break the link", async () => {
    show(site({ store: { name: "Raj & Sons #1" }, payment: { ...payment, upi_id: "a.b-c_d@ybl" } }));
    const href = (await screen.findByRole("link", { name: /Pay in my UPI app/ })).getAttribute("href")!;
    const url = new URL(href);
    expect(url.searchParams.get("pn")).toBe("Raj & Sons #1");
    expect(url.searchParams.get("pa")).toBe("a.b-c_d@ybl");
    expect([...url.searchParams.keys()]).toEqual(["pa", "pn", "am", "cu", "tn"]);
  });

  it("no UPI link and no Copy button when the owner gave only a QR picture", async () => {
    show(site({ payment: { qr_url: payment.qr_url, upi_id: "", note: "" } }));
    await screen.findByRole("img", { name: /QR/ });
    expect(screen.queryByRole("link", { name: /Pay in my UPI app/ })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Copy/ })).not.toBeInTheDocument();
  });

  it("the Copy button copies the UPI ID and confirms", async () => {
    const user = userEvent.setup();
    show();
    await user.click(await screen.findByRole("button", { name: /Copy/ }));
    expect(await screen.findByRole("button", { name: /Copied/ })).toBeInTheDocument();
    expect(await navigator.clipboard.readText()).toBe("shop@okaxis");
  });

  it("no QR set yet: a polite message, no broken picture, and the order can still be sent", async () => {
    show(site({ payment: { qr_url: "", upi_id: "", note: "" } }));
    expect(await screen.findByText(/Online payment details are not available yet/)).toBeInTheDocument();
    expect(screen.queryByRole("img", { name: /QR/ })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Send my order on WhatsApp/ })).toBeInTheDocument();
  });
});

describe("Checkout: 'I have paid' message", () => {
  beforeEach(() => {
    seedCart([cartLine({ productId: "1", name: "Katana", price: 1200, qty: 2 }), cartLine({ productId: "2", slug: "dagger", name: "Dagger", price: 700 })]);
    live(katana, dagger);
  });

  it("opens WhatsApp to the shop with the full order text", async () => {
    const open = vi.spyOn(window, "open").mockReturnValue(null);
    show();
    await userEvent.type(await screen.findByLabelText(/Your name/), "Asha");
    await userEvent.click(screen.getByRole("button", { name: /I have paid/ }));
    expect(open).toHaveBeenCalledTimes(1);
    const [url, target, features] = open.mock.calls[0] as [string, string, string];
    expect(url.startsWith("https://wa.me/919876543210?text=")).toBe(true);
    expect(target).toBe("_blank");
    expect(features).toContain("noopener");
    const text = new URL(url).searchParams.get("text");
    expect(text).toBe("Hello! I have paid ₹3,100 for my order (Asha):\n1. 2 x Katana - ₹2,400\n2. 1 x Dagger - ₹700\nTotal: ₹3,100\nI am sending the payment screenshot now.");
  });

  it("the name is optional", async () => {
    const open = vi.spyOn(window, "open").mockReturnValue(null);
    show();
    await userEvent.click(await screen.findByRole("button", { name: /I have paid/ }));
    const text = new URL((open.mock.calls[0] as [string])[0]).searchParams.get("text")!;
    expect(text).toContain("for my order:");
    expect(text).not.toContain("()");
  });

  it("afterwards says thank you and offers to clear the cart", async () => {
    vi.spyOn(window, "open").mockReturnValue(null);
    show();
    await userEvent.click(await screen.findByRole("button", { name: /I have paid/ }));
    expect(screen.getByText("Thank you!")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Clear my cart" }));
    expect(await screen.findByText("Your cart is empty.")).toBeInTheDocument();
    expect(JSON.parse(localStorage.getItem("cart:v1")!)).toEqual([]);
  });

  it("items that cannot be ordered are left out of the message", async () => {
    live(katana); // the dagger disappeared
    const open = vi.spyOn(window, "open").mockReturnValue(null);
    show();
    await waitFor(() => expect(screen.getByText("No longer available")).toBeInTheDocument());
    await userEvent.click(screen.getByRole("button", { name: /I have paid/ }));
    const text = new URL((open.mock.calls[0] as [string])[0]).searchParams.get("text")!;
    expect(text).not.toContain("Dagger");
    expect(text).toContain("Total: ₹2,400");
  });
});

describe("Checkout: WhatsApp not set up", () => {
  it("shows another way to reach the shop instead of a dead button", async () => {
    seedCart([cartLine()]);
    live(katana);
    show(site({ contact: { whatsapp: "", phone: "98765 43211", phone_tel: "+919876543211", email: "a@b.co" } }));
    await screen.findByRole("img", { name: /QR/ });
    expect(screen.queryByRole("button", { name: /I have paid/ })).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "98765 43211" })).toHaveAttribute("href", "tel:+919876543211");
    expect(screen.getByRole("link", { name: "a@b.co" })).toHaveAttribute("href", "mailto:a@b.co");
  });
});
