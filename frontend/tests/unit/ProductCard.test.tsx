import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import ProductCard from "@/components/site/ProductCard";
import { useCart } from "@/lib/cart";
import { makeProduct, makeSite, renderWithProviders } from "./helpers";

function CartCount() {
  const { totalItems, items } = useCart();
  return <output aria-label="cart">{totalItems}:{items.map((i) => `${i.name}x${i.qty}`).join(",")}</output>;
}
const show = (product = makeProduct(), site = makeSite()) => renderWithProviders(<><ProductCard product={product} /><CartCount /></>, { site });

describe("ProductCard", () => {
  it("shows the name as a link to the product page", () => {
    show(makeProduct({ name: "Samurai Katana", slug: "samurai-katana" }));
    expect(screen.getByRole("link", { name: "Samurai Katana" })).toHaveAttribute("href", "/product/samurai-katana");
  });

  it("shows the price with the shop's currency and Indian grouping", () => {
    show(makeProduct({ price: 125000 }));
    expect(screen.getByText("₹1,25,000")).toBeInTheDocument();
    expect(screen.queryByText(/Save/)).not.toBeInTheDocument();
  });

  it("uses another currency symbol when the owner set one", () => {
    show(makeProduct({ price: 1500 }), makeSite({ store: { currency: "$" } }));
    expect(screen.getByText("$1,500")).toBeInTheDocument();
  });

  it("on sale: shows the sale price, the struck-out old price and a Save badge", () => {
    show(makeProduct({ price: 1200, original_price: 1500 }));
    expect(screen.getByText("₹1,200").tagName).toBe("STRONG");
    expect(screen.getByText("₹1,500").tagName).toBe("S");
    expect(screen.getByText("Save 20%")).toBeInTheDocument();
  });

  it("shows the first picture with the product name as its text", () => {
    show(makeProduct({ name: "Katana", images: ["https://res.cloudinary.com/a.webp", "https://res.cloudinary.com/b.webp"] }));
    expect(screen.getByRole("img", { name: "Katana" })).toHaveAttribute("src", "https://res.cloudinary.com/a.webp");
  });

  it("without a picture it shows a placeholder instead of a broken image", () => {
    show(makeProduct({ images: [], name: "No photo" }));
    expect(screen.getByRole("img", { name: /No photo/ })).not.toHaveAttribute("src");
  });

  it("Add to cart puts the product in the cart", async () => {
    show(makeProduct({ id: 3, name: "Katana", price: 1200 }));
    await userEvent.click(screen.getByRole("button", { name: /Add to cart/ }));
    expect(screen.getByLabelText("cart")).toHaveTextContent("1:Katanax1");
  });

  it("clicking twice makes quantity 2", async () => {
    show();
    const b = screen.getByRole("button", { name: /Add/ });
    await userEvent.click(b);
    await userEvent.click(b);
    expect(screen.getByLabelText("cart")).toHaveTextContent("2:Katanax2");
  });

  it("shows 'Added' feedback after adding", async () => {
    show();
    await userEvent.click(screen.getByRole("button", { name: /Add to cart/ }));
    expect(screen.getByRole("button", { name: /Added/ })).toBeInTheDocument();
  });

  it("sold out: button says Out of stock, is disabled and adds nothing", async () => {
    show(makeProduct({ in_stock: false }));
    const b = screen.getByRole("button", { name: "Out of stock" });
    expect(b).toBeDisabled();
    await userEvent.click(b);
    expect(screen.getByLabelText("cart")).toHaveTextContent("0:");
  });
});
