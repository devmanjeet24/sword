import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import ProductListing from "@/components/site/ProductListing";
import type { Category } from "@/lib/site";
import { makeProduct, makeSite, renderWithProviders } from "./helpers";

const cat = (slug: string, name: string): Category => ({ id: slug.length, slug, name, description: "", image_url: "" });
const site = makeSite({ categories: [cat("swords", "Swords"), cat("daggers", "Daggers")] as never });

const products = [
  makeProduct({ id: 1, name: "Mid Sword", price: 1500, category: { slug: "swords", name: "Swords" } }),
  makeProduct({ id: 2, name: "Cheap Dagger", price: 500, category: { slug: "daggers", name: "Daggers" } }),
  makeProduct({ id: 3, name: "Pricey Sword", price: 9000, category: { slug: "swords", name: "Swords" } }),
  makeProduct({ id: 4, name: "Loose Item", price: 100, category: null }),
];

const shownNames = () => screen.getAllByRole("heading", { level: 3 }).map((h) => h.textContent);
const render = (list = products, showFilters = true) => renderWithProviders(<ProductListing products={list} showFilters={showFilters} />, { site });

describe("product listing: filtering", () => {
  it("shows everything first, with a count", () => {
    render();
    expect(shownNames()).toEqual(["Mid Sword", "Cheap Dagger", "Pricey Sword", "Loose Item"]);
    expect(screen.getByText("4 products")).toBeInTheDocument();
  });

  it("filters by category", async () => {
    render();
    await userEvent.click(screen.getByRole("button", { name: "Swords" }));
    expect(shownNames()).toEqual(["Mid Sword", "Pricey Sword"]);
    expect(screen.getByRole("button", { name: "Swords" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByText("2 products")).toBeInTheDocument();
  });

  it("'All' brings everything back, including products without a category", async () => {
    render();
    await userEvent.click(screen.getByRole("button", { name: "Daggers" }));
    expect(shownNames()).toEqual(["Cheap Dagger"]);
    await userEvent.click(screen.getByRole("button", { name: "All" }));
    expect(shownNames()).toHaveLength(4);
  });

  it("says '1 product' in the singular", async () => {
    render();
    await userEvent.click(screen.getByRole("button", { name: "Daggers" }));
    expect(screen.getByText("1 product")).toBeInTheDocument();
  });

  it("a category with no products shows the empty message and a way back", async () => {
    renderWithProviders(<ProductListing products={[products[0]]} />, { site });
    await userEvent.click(screen.getByRole("button", { name: "Daggers" }));
    expect(screen.getByRole("heading", { name: "No products found" })).toBeInTheDocument();
    expect(screen.getByText("Nothing matches this selection yet.")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Show all products" }));
    expect(shownNames()).toEqual(["Mid Sword"]);
  });

  it("a shop with no products yet says so", () => {
    render([]);
    expect(screen.getByRole("heading", { name: "No products found" })).toBeInTheDocument();
    expect(screen.getByText("New products will appear here soon.")).toBeInTheDocument();
    expect(screen.getByText("0 products")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Show all products" })).not.toBeInTheDocument();
  });

  it("no filter buttons on category pages (showFilters=false) or when the shop has no categories", () => {
    const { unmount } = render(products, false);
    expect(screen.queryByRole("group", { name: "Filter by category" })).not.toBeInTheDocument();
    unmount();
    renderWithProviders(<ProductListing products={products} />, { site: makeSite() });
    expect(screen.queryByRole("group", { name: "Filter by category" })).not.toBeInTheDocument();
  });
});

describe("product listing: sorting", () => {
  const sortBy = (value: string) => userEvent.selectOptions(screen.getByRole("combobox", { name: /Sort by/ }), value);

  it("offers featured, low to high, high to low and top rated", () => {
    render();
    const options = within(screen.getByRole("combobox")).getAllByRole("option").map((o) => o.textContent);
    expect(options).toEqual(["Featured", "Price: low to high", "Price: high to low", "Top rated"]);
  });

  it("price low to high", async () => {
    render();
    await sortBy("price-asc");
    expect(shownNames()).toEqual(["Loose Item", "Cheap Dagger", "Mid Sword", "Pricey Sword"]);
  });

  it("price high to low", async () => {
    render();
    await sortBy("price-desc");
    expect(shownNames()).toEqual(["Pricey Sword", "Mid Sword", "Cheap Dagger", "Loose Item"]);
  });

  it("back to featured keeps the order the server sent", async () => {
    render();
    await sortBy("price-asc");
    await sortBy("featured");
    expect(shownNames()).toEqual(["Mid Sword", "Cheap Dagger", "Pricey Sword", "Loose Item"]);
  });

  it("Top rated puts the shop's featured picks first and keeps the rest in order", async () => {
    render([makeProduct({ id: 1, name: "Plain A" }), makeProduct({ id: 2, name: "Best B", is_featured: true }), makeProduct({ id: 3, name: "Plain C" }), makeProduct({ id: 4, name: "Best D", is_featured: true })]);
    await sortBy("top-rated");
    expect(shownNames()).toEqual(["Best B", "Best D", "Plain A", "Plain C"]);
  });

  it("sorting uses the price the customer pays (the sale price)", async () => {
    render([makeProduct({ id: 1, name: "On sale", price: 800, original_price: 5000 }), makeProduct({ id: 2, name: "Regular", price: 1000 })]);
    await sortBy("price-asc");
    expect(shownNames()).toEqual(["On sale", "Regular"]);
  });

  it("sort and filter work together", async () => {
    render();
    await userEvent.click(screen.getByRole("button", { name: "Swords" }));
    await sortBy("price-desc");
    expect(shownNames()).toEqual(["Pricey Sword", "Mid Sword"]);
  });

  it("equal prices keep their original order", async () => {
    render([makeProduct({ id: 1, name: "First", price: 100 }), makeProduct({ id: 2, name: "Second", price: 100 })]);
    await sortBy("price-desc");
    expect(shownNames()).toEqual(["First", "Second"]);
  });

  it("does not change the list that was passed in", async () => {
    const list = [...products];
    render(list);
    await sortBy("price-asc");
    expect(list.map((p) => p.id)).toEqual([1, 2, 3, 4]);
  });
});
