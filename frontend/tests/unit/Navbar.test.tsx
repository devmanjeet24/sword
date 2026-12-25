import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { usePathname } from "next/navigation";
import { describe, expect, it, vi } from "vitest";
import Navbar from "@/components/site/Navbar";
import type { Category } from "@/lib/site";
import { CartControls, makeProduct, makeSite, renderWithProviders } from "./helpers";

const cats: Category[] = [
  { id: 1, slug: "swords", name: "Swords", description: "Long blades", image_url: "" },
  { id: 2, slug: "daggers", name: "Daggers", description: "", image_url: "" },
];
const show = (site = makeSite({ categories: cats as never, contact: { whatsapp: "919876543210", phone_tel: "+919876543211" } })) =>
  renderWithProviders(<><Navbar /><CartControls product={makeProduct()} /></>, { site });
const panel = () => screen.getByRole("dialog", { name: "Menu", hidden: true });

describe("Navbar: mobile menu", () => {
  it("is closed at first", () => {
    show();
    expect(panel()).toHaveAttribute("inert");
    expect(screen.getByRole("button", { name: "Open menu" })).toHaveAttribute("aria-expanded", "false");
    expect(document.body).not.toHaveAttribute("data-menu-open");
  });

  it("the burger button opens it", async () => {
    show();
    await userEvent.click(screen.getByRole("button", { name: "Open menu" }));
    expect(panel()).not.toHaveAttribute("inert");
    expect(screen.getByRole("button", { name: "Open menu" })).toHaveAttribute("aria-expanded", "true");
    expect(document.body).toHaveAttribute("data-menu-open", "true");
  });

  it("the X button closes it", async () => {
    show();
    await userEvent.click(screen.getByRole("button", { name: "Open menu" }));
    await userEvent.click(within(panel()).getByRole("button", { name: "Close menu" }));
    expect(panel()).toHaveAttribute("inert");
    expect(document.body).not.toHaveAttribute("data-menu-open");
  });

  it("Esc closes it", async () => {
    show();
    await userEvent.click(screen.getByRole("button", { name: "Open menu" }));
    await userEvent.keyboard("{Escape}");
    expect(panel()).toHaveAttribute("inert");
  });

  it("clicking the dark overlay closes it", async () => {
    const { container } = show();
    await userEvent.click(screen.getByRole("button", { name: "Open menu" }));
    await userEvent.click(container.querySelector(".overlay") as HTMLElement);
    expect(panel()).toHaveAttribute("inert");
  });

  it("opening locks scrolling and closing releases it", async () => {
    show();
    await userEvent.click(screen.getByRole("button", { name: "Open menu" }));
    expect(document.body.style.overflow).toBe("hidden");
    await userEvent.keyboard("{Escape}");
    expect(document.body.style.overflow).not.toBe("hidden");
  });

  it("the Categories accordion opens and closes", async () => {
    show();
    await userEvent.click(screen.getByRole("button", { name: "Open menu" }));
    const acc = within(panel()).getByRole("button", { name: "Categories" });
    expect(acc).toHaveAttribute("aria-expanded", "false");
    await userEvent.click(acc);
    expect(acc).toHaveAttribute("aria-expanded", "true");
    expect(within(panel()).getByRole("link", { name: "Swords" })).toHaveAttribute("href", "/category/swords");
    await userEvent.click(acc);
    expect(acc).toHaveAttribute("aria-expanded", "false");
  });

  it("has WhatsApp and Call buttons from the admin settings", async () => {
    show();
    const p = within(panel());
    expect(p.getByRole("link", { name: /WhatsApp us/, hidden: true })).toHaveAttribute("href", "https://wa.me/919876543210");
    expect(p.getByRole("link", { name: /Call us/, hidden: true })).toHaveAttribute("href", "tel:+919876543211");
  });

  it("no WhatsApp / Call buttons when the owner has not set numbers", () => {
    show(makeSite({ categories: cats as never }));
    expect(within(panel()).queryByRole("link", { name: /WhatsApp us/, hidden: true })).not.toBeInTheDocument();
    expect(within(panel()).queryByRole("link", { name: /Call us/, hidden: true })).not.toBeInTheDocument();
  });

  it("closes itself after moving to another page", async () => {
    const { rerender } = show();
    await userEvent.click(screen.getByRole("button", { name: "Open menu" }));
    expect(panel()).not.toHaveAttribute("inert");
    vi.mocked(usePathname).mockReturnValue("/products");
    rerender(<><Navbar /><CartControls product={makeProduct()} /></>);
    expect(panel()).toHaveAttribute("inert");
    vi.mocked(usePathname).mockReturnValue("/");
  });
});

describe("Navbar: categories dropdown (desktop)", () => {
  const desktopNav = () => within(screen.getByRole("navigation", { name: "Main" }));
  const trigger = () => desktopNav().getByRole("button", { name: "Categories" });

  it("opens by click and lists the categories with descriptions", async () => {
    show();
    await userEvent.click(trigger());
    expect(trigger()).toHaveAttribute("aria-expanded", "true");
    const menu = screen.getByRole("menu");
    expect(within(menu).getAllByRole("menuitem").map((i) => i.textContent)).toEqual(["SwordsLong blades", "Daggers"]);
    expect(within(menu).getByRole("menuitem", { name: /Swords/ })).toHaveAttribute("href", "/category/swords");
  });

  it("closes on a second click", async () => {
    show();
    await userEvent.click(trigger());
    await userEvent.click(trigger());
    expect(trigger()).toHaveAttribute("aria-expanded", "false");
  });

  it("closes with Esc and gives focus back to the button", async () => {
    show();
    await userEvent.click(trigger());
    await userEvent.keyboard("{Escape}");
    expect(trigger()).toHaveAttribute("aria-expanded", "false");
    expect(trigger()).toHaveFocus();
  });

  it("opens with the arrow keys", async () => {
    show();
    trigger().focus();
    await userEvent.keyboard("{ArrowDown}");
    expect(trigger()).toHaveAttribute("aria-expanded", "true");
  });

  it("has no Categories menu when the shop has no categories", () => {
    show(makeSite());
    expect(screen.queryByRole("button", { name: "Categories" })).not.toBeInTheDocument();
    expect(desktopNav().getByRole("link", { name: "All Products" })).toHaveAttribute("href", "/products");
  });
});

describe("Navbar: cart button", () => {
  it("shows no badge for an empty cart and says so in its label", () => {
    show();
    const b = screen.getByRole("button", { name: "Open cart, 0 items" });
    expect(within(b).queryByText(/\d/)).not.toBeInTheDocument();
  });

  it("the badge counts items and follows the cart", async () => {
    show();
    await userEvent.click(screen.getByText("test-add"));
    expect(screen.getByRole("button", { name: "Open cart, 1 item" })).toHaveTextContent("1");
    await userEvent.click(screen.getByText("test-add-3"));
    expect(screen.getByRole("button", { name: "Open cart, 4 items" })).toHaveTextContent("4");
    await userEvent.click(screen.getByText("test-clear"));
    expect(screen.getByRole("button", { name: "Open cart, 0 items" })).toBeInTheDocument();
  });

  it("clicking it opens the cart drawer", async () => {
    show();
    await userEvent.click(screen.getByRole("button", { name: /Open cart/ }));
    expect(screen.getByText("test-open")).toBeInTheDocument(); // (drawer itself is tested in CartDrawer.test.tsx)
  });
});

describe("Navbar: brand", () => {
  it("shows the store name as text, or the logo picture when there is one", () => {
    const { unmount } = show(makeSite({ store: { name: "Sword Co" } }));
    expect(screen.getByRole("link", { name: "Sword Co" })).toHaveAttribute("href", "/");
    unmount();
    show(makeSite({ store: { name: "Sword Co", logo_url: "https://res.cloudinary.com/logo.webp" } }));
    expect(screen.getByRole("img", { name: "Sword Co" })).toHaveAttribute("src", "https://res.cloudinary.com/logo.webp");
  });

  it("falls back to 'Store' when the owner has not entered a name", () => {
    show(makeSite({ store: { name: "" } }));
    expect(screen.getByRole("link", { name: "Store" })).toBeInTheDocument();
  });
});
