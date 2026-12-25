import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import CartDrawer from "@/components/site/CartDrawer";
import { CartControls, cartLine, makeProduct, makeSite, renderWithProviders, seedCart } from "./helpers";

const show = (site = makeSite()) => renderWithProviders(<><CartControls product={makeProduct({ price: 1200 })} /><CartDrawer /></>, { site });
const drawer = () => screen.getByRole("dialog", { name: "Shopping cart", hidden: true });

describe("CartDrawer: empty", () => {
  it("shows the empty message and a way to keep shopping, with no Checkout button", () => {
    show();
    expect(within(drawer()).getByText("Your cart is empty.")).toBeInTheDocument();
    expect(within(drawer()).getByRole("link", { name: "Continue shopping", hidden: true })).toHaveAttribute("href", "/products");
    expect(within(drawer()).queryByRole("link", { name: "Checkout", hidden: true })).not.toBeInTheDocument();
    expect(within(drawer()).queryByText("Subtotal")).not.toBeInTheDocument();
  });

  it("is hidden from keyboard and screen readers while closed, available when opened", async () => {
    show();
    expect(drawer()).toHaveAttribute("inert");
    await userEvent.click(screen.getByText("test-open"));
    expect(drawer()).not.toHaveAttribute("inert");
  });
});

describe("CartDrawer: with items", () => {
  const items = [cartLine({ productId: "1", name: "Katana", price: 1200, qty: 2 }), cartLine({ productId: "2", name: "Dagger", price: 700, qty: 1 })];

  it("lists every line with its price and quantity", () => {
    seedCart(items);
    show();
    const d = within(drawer());
    expect(d.getByRole("heading", { name: /Your cart/, hidden: true })).toHaveTextContent("Your cart (3)");
    expect(d.getByRole("link", { name: "Katana", hidden: true })).toHaveAttribute("href", "/product/katana");
    expect(d.getByText("₹2,400")).toBeInTheDocument(); // line total
    expect(d.getByText("₹3,100")).toBeInTheDocument(); // subtotal 2400 + 700
    expect(d.getAllByText("₹700").length).toBeGreaterThanOrEqual(1);
  });

  it("the + and − buttons change the quantity and the total", async () => {
    seedCart(items);
    show();
    await userEvent.click(screen.getByText("test-open"));
    const d = within(drawer());
    await userEvent.click(d.getByRole("button", { name: "Increase quantity of Dagger" }));
    expect(d.getByText("₹3,800")).toBeInTheDocument();
    await userEvent.click(d.getByRole("button", { name: "Decrease quantity of Katana" }));
    expect(d.getByText("₹2,600")).toBeInTheDocument(); // 1200 + 2*700
    expect(d.getByRole("heading", { name: /Your cart/ })).toHaveTextContent("Your cart (3)");
  });

  it("the − button is disabled at 1 and the + button at 10", () => {
    seedCart([cartLine({ productId: "1", name: "Low", qty: 1 }), cartLine({ productId: "2", name: "High", qty: 10 })]);
    show();
    const d = within(drawer());
    expect(d.getByRole("button", { name: "Decrease quantity of Low", hidden: true })).toBeDisabled();
    expect(d.getByRole("button", { name: "Increase quantity of High", hidden: true })).toBeDisabled();
    expect(d.getByRole("button", { name: "Increase quantity of Low", hidden: true })).toBeEnabled();
  });

  it("remove deletes the line and the total follows; removing the last shows the empty message", async () => {
    seedCart(items);
    show();
    await userEvent.click(screen.getByText("test-open"));
    const d = within(drawer());
    await userEvent.click(d.getByRole("button", { name: "Remove Katana" }));
    expect(d.queryByText("Katana")).not.toBeInTheDocument();
    expect(d.getByText("Subtotal").parentElement).toHaveTextContent("₹700");
    await userEvent.click(d.getByRole("button", { name: "Remove Dagger" }));
    expect(d.getByText("Your cart is empty.")).toBeInTheDocument();
  });

  it("Checkout is a link to /checkout, and the note explains the QR payment", () => {
    seedCart(items);
    show();
    expect(within(drawer()).getByRole("link", { name: "Checkout", hidden: true })).toHaveAttribute("href", "/checkout");
    expect(within(drawer()).getByText("You pay by scanning our QR code")).toBeInTheDocument();
  });

  it("clicking Checkout closes the drawer", async () => {
    seedCart(items);
    show();
    await userEvent.click(screen.getByText("test-open"));
    expect(drawer()).not.toHaveAttribute("inert");
    await userEvent.click(within(drawer()).getByRole("link", { name: "Checkout" }));
    expect(drawer()).toHaveAttribute("inert");
  });

  it("the close button, the dark overlay and the Esc key all close it", async () => {
    seedCart(items);
    const { container } = show();
    const open = () => userEvent.click(screen.getByText("test-open"));
    await open();
    await userEvent.click(within(drawer()).getByRole("button", { name: "Close cart" }));
    expect(drawer()).toHaveAttribute("inert");
    await open();
    await userEvent.click(container.querySelector(".overlay") as HTMLElement);
    expect(drawer()).toHaveAttribute("inert");
    await open();
    await userEvent.keyboard("{Escape}");
    expect(drawer()).toHaveAttribute("inert");
  });

  it("opening locks page scrolling, closing releases it", async () => {
    seedCart(items);
    show();
    await userEvent.click(screen.getByText("test-open"));
    expect(document.body.style.overflow).toBe("hidden");
    await userEvent.keyboard("{Escape}");
    expect(document.body.style.overflow).not.toBe("hidden");
  });

  it("uses the shop's currency", () => {
    seedCart(items);
    show(makeSite({ store: { currency: "$" } }));
    expect(within(drawer()).getByText("$3,100")).toBeInTheDocument();
  });

  it("shows the 'Added to cart' message after adding", async () => {
    show();
    await userEvent.click(screen.getByText("test-add"));
    expect(screen.getByRole("status")).toHaveTextContent("Added to cart: Katana");
  });
});
