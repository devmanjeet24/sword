import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import ProductGallery from "@/components/site/ProductGallery";
import ProductPurchase from "@/components/site/ProductPurchase";
import { useCart } from "@/lib/cart";
import { makeProduct, makeSite, renderWithProviders } from "./helpers";

function Cart() {
  const { items } = useCart();
  return <output aria-label="cart">{items.map((i) => `${i.name}x${i.qty}`).join(",")}</output>;
}
const show = (product = makeProduct({ name: "Katana" }), site = makeSite({ contact: { whatsapp: "919876543210" } })) =>
  renderWithProviders(<><ProductPurchase product={product} /><Cart /></>, { site });

describe("ProductPurchase (the buy box on a product page)", () => {
  it("quantity starts at 1 and goes up and down within 1..10", async () => {
    show();
    const qty = () => screen.getByRole("group", { name: "Quantity" }).querySelector("span")!.textContent;
    expect(qty()).toBe("1");
    expect(screen.getByRole("button", { name: "Decrease quantity" })).toBeDisabled();
    await userEvent.click(screen.getByRole("button", { name: "Increase quantity" }));
    expect(qty()).toBe("2");
    for (let i = 0; i < 20; i++) if (!screen.getByRole("button", { name: "Increase quantity" }).hasAttribute("disabled")) await userEvent.click(screen.getByRole("button", { name: "Increase quantity" }));
    expect(qty()).toBe("10");
    expect(screen.getByRole("button", { name: "Increase quantity" })).toBeDisabled();
  });

  it("Add to cart adds the chosen quantity", async () => {
    show();
    await userEvent.click(screen.getByRole("button", { name: "Increase quantity" }));
    await userEvent.click(screen.getByRole("button", { name: "Increase quantity" }));
    await userEvent.click(screen.getByRole("button", { name: /Add to cart/ }));
    expect(screen.getByLabelText("cart")).toHaveTextContent("Katanax3");
  });

  it("Order on WhatsApp opens a chat with the product, the quantity and this page's address", async () => {
    const open = vi.spyOn(window, "open").mockReturnValue(null);
    show();
    await userEvent.click(screen.getByRole("button", { name: "Increase quantity" }));
    await userEvent.click(screen.getByRole("button", { name: /Order on WhatsApp/ }));
    const url = (open.mock.calls[0] as [string])[0];
    expect(url.startsWith("https://wa.me/919876543210?text=")).toBe(true);
    const text = new URL(url).searchParams.get("text")!;
    expect(text).toContain("order 2 x Katana");
    expect(text).toContain(window.location.href);
  });

  it("no WhatsApp button when the owner has not set a WhatsApp number", () => {
    show(makeProduct(), makeSite());
    expect(screen.queryByRole("button", { name: /Order on WhatsApp/ })).not.toBeInTheDocument();
  });

  it("sold out: nothing can be bought", async () => {
    show(makeProduct({ in_stock: false }));
    expect(screen.getByRole("button", { name: "Out of stock" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Increase quantity" })).toBeDisabled();
    expect(screen.getByLabelText("cart")).toBeEmptyDOMElement();
  });
});

describe("ProductGallery", () => {
  const imgs = ["https://res.cloudinary.com/1.webp", "https://res.cloudinary.com/2.webp", "https://res.cloudinary.com/3.webp"];

  it("shows the first picture large and a thumbnail per picture", () => {
    renderWithProviders(<ProductGallery name="Katana" images={imgs} />);
    expect(screen.getByRole("img", { name: "Katana - view 1" })).toHaveAttribute("src", imgs[0]);
    expect(screen.getAllByRole("button", { name: /Show image/ })).toHaveLength(3);
  });

  it("clicking a thumbnail swaps the large picture", async () => {
    renderWithProviders(<ProductGallery name="Katana" images={imgs} />);
    await userEvent.click(screen.getByRole("button", { name: "Show image 3 of 3" }));
    expect(screen.getByRole("img", { name: "Katana - view 3" })).toHaveAttribute("src", imgs[2]);
  });

  it("one picture: no thumbnails", () => {
    renderWithProviders(<ProductGallery name="Katana" images={[imgs[0]]} />);
    expect(screen.queryByRole("group", { name: "Product images" })).not.toBeInTheDocument();
  });

  it("no pictures: a placeholder, not a broken image", () => {
    renderWithProviders(<ProductGallery name="Katana" images={[]} />);
    expect(screen.getByRole("img", { name: /Katana/ })).not.toHaveAttribute("src");
  });
});
