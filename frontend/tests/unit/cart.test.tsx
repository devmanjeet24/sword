import { act, renderHook } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import { CartProvider, MAX_QTY, MIN_QTY, useAddToCart, useCart } from "@/lib/cart";
import { CART_KEY, cartLine, makeProduct, seedCart } from "./helpers";

const wrapper = ({ children }: { children: ReactNode }) => <CartProvider>{children}</CartProvider>;
const setup = () => renderHook(() => useCart(), { wrapper });
const saved = () => JSON.parse(localStorage.getItem(CART_KEY) ?? "null");

describe("cart: adding", () => {
  it("starts empty", () => {
    const { result } = setup();
    expect(result.current.items).toEqual([]);
    expect(result.current.totalItems).toBe(0);
    expect(result.current.subtotal).toBe(0);
  });

  it("adds a product with the fields the cart needs", () => {
    const { result } = setup();
    act(() => result.current.addItem(makeProduct({ id: 7, slug: "dagger", name: "Dagger", price: 700, images: ["https://x/img.webp"] })));
    expect(result.current.items).toEqual([{ productId: "7", slug: "dagger", name: "Dagger", price: 700, image: "https://x/img.webp", qty: 1 }]);
  });

  it("uses an empty image when the product has no pictures", () => {
    const { result } = setup();
    act(() => result.current.addItem(makeProduct({ images: [] })));
    expect(result.current.items[0].image).toBe("");
  });

  it("adding the same product again increases the quantity instead of a second line", () => {
    const { result } = setup();
    act(() => result.current.addItem(makeProduct()));
    act(() => result.current.addItem(makeProduct()));
    expect(result.current.items).toHaveLength(1);
    expect(result.current.items[0].qty).toBe(2);
  });

  it("different products are separate lines", () => {
    const { result } = setup();
    act(() => result.current.addItem(makeProduct({ id: 1 })));
    act(() => result.current.addItem(makeProduct({ id: 2, name: "Other" })));
    expect(result.current.items.map((i) => i.productId)).toEqual(["1", "2"]);
  });

  it("can add several at once", () => {
    const { result } = setup();
    act(() => result.current.addItem(makeProduct(), 3));
    expect(result.current.items[0].qty).toBe(3);
  });

  it("quantity never goes above the maximum", () => {
    const { result } = setup();
    act(() => result.current.addItem(makeProduct(), 8));
    act(() => result.current.addItem(makeProduct(), 8));
    expect(result.current.items[0].qty).toBe(MAX_QTY);
    expect(MAX_QTY).toBe(10);
  });

  it("adding 0, negative or nonsense quantities gives at least 1", () => {
    const { result } = setup();
    act(() => result.current.addItem(makeProduct({ id: 1 }), 0));
    act(() => result.current.addItem(makeProduct({ id: 2 }), -4));
    act(() => result.current.addItem(makeProduct({ id: 3 }), Number.NaN));
    expect(result.current.items.map((i) => i.qty)).toEqual([1, 1, 1]);
    expect(MIN_QTY).toBe(1);
  });

  it("shows a toast and it disappears by itself", () => {
    vi.useFakeTimers();
    const { result } = setup();
    act(() => result.current.addItem(makeProduct({ name: "Katana" })));
    expect(result.current.toast?.message).toBe("Added to cart: Katana");
    act(() => { vi.advanceTimersByTime(2300); });
    expect(result.current.toast).toBeNull();
  });
});

describe("cart: changing", () => {
  it("updateQty sets the quantity", () => {
    const { result } = setup();
    act(() => result.current.addItem(makeProduct()));
    act(() => result.current.updateQty("1", 5));
    expect(result.current.items[0].qty).toBe(5);
  });

  it("updateQty is limited to 1..10 (a cart line cannot be zero or negative)", () => {
    const { result } = setup();
    act(() => result.current.addItem(makeProduct()));
    act(() => result.current.updateQty("1", 0));
    expect(result.current.items[0].qty).toBe(1);
    act(() => result.current.updateQty("1", -3));
    expect(result.current.items[0].qty).toBe(1);
    act(() => result.current.updateQty("1", 99));
    expect(result.current.items[0].qty).toBe(10);
    act(() => result.current.updateQty("1", 2.9));
    expect(result.current.items[0].qty).toBe(2);
  });

  it("updateQty on an unknown product changes nothing", () => {
    const { result } = setup();
    act(() => result.current.addItem(makeProduct()));
    act(() => result.current.updateQty("999", 5));
    expect(result.current.items[0].qty).toBe(1);
  });

  it("remove deletes only that line", () => {
    const { result } = setup();
    act(() => result.current.addItem(makeProduct({ id: 1 })));
    act(() => result.current.addItem(makeProduct({ id: 2, name: "B" })));
    act(() => result.current.removeItem("1"));
    expect(result.current.items.map((i) => i.productId)).toEqual(["2"]);
  });

  it("clear empties the cart", () => {
    const { result } = setup();
    act(() => result.current.addItem(makeProduct({ id: 1 })));
    act(() => result.current.addItem(makeProduct({ id: 2 })));
    act(() => result.current.clearCart());
    expect(result.current.items).toEqual([]);
    expect(saved()).toEqual([]);
  });
});

describe("cart: totals", () => {
  it("totalItems adds the quantities, subtotal multiplies price by quantity", () => {
    const { result } = setup();
    act(() => result.current.addItem(makeProduct({ id: 1, price: 1200 }), 2));
    act(() => result.current.addItem(makeProduct({ id: 2, name: "B", price: 700 }), 1));
    expect(result.current.totalItems).toBe(3);
    expect(result.current.subtotal).toBe(1200 * 2 + 700);
  });

  it("uses the price that was paid-for at add time (the sale price the API sent)", () => {
    const { result } = setup();
    act(() => result.current.addItem(makeProduct({ price: 1200, original_price: 1500 })));
    expect(result.current.subtotal).toBe(1200);
  });
});

describe("cart: drawer", () => {
  it("opens and closes", () => {
    const { result } = setup();
    expect(result.current.isOpen).toBe(false);
    act(() => result.current.openCart());
    expect(result.current.isOpen).toBe(true);
    act(() => result.current.closeCart());
    expect(result.current.isOpen).toBe(false);
  });

  it("useCart outside the provider explains the mistake", () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => renderHook(() => useCart())).toThrow(/CartProvider/);
    spy.mockRestore();
  });
});

describe("cart: saved in the browser", () => {
  it("is marked hydrated after the saved cart is read", () => {
    const { result } = setup();
    expect(result.current.hydrated).toBe(true);
  });

  it("restores a saved cart", () => {
    seedCart([cartLine({ productId: "4", name: "Saved", price: 500, qty: 3 })]);
    const { result } = setup();
    expect(result.current.items).toEqual([{ productId: "4", slug: "katana", name: "Saved", price: 500, image: "", qty: 3 }]);
    expect(result.current.subtotal).toBe(1500);
  });

  it("writes every change back to storage", () => {
    const { result } = setup();
    act(() => result.current.addItem(makeProduct({ id: 9 }), 2));
    expect(saved()).toEqual([expect.objectContaining({ productId: "9", qty: 2 })]);
  });

  it("does not overwrite a saved cart with an empty one before it has been read", () => {
    seedCart([cartLine()]);
    setup();
    expect(saved()).toHaveLength(1);
  });

  it.each([
    ["invalid JSON", "{not json"],
    ["a number", "5"],
    ["an object", '{"a":1}'],
    ["null", "null"],
    ["empty string", ""],
  ])("corrupted storage (%s) does not crash and gives an empty cart", (_n, raw) => {
    localStorage.setItem(CART_KEY, raw);
    const { result } = setup();
    expect(result.current.items).toEqual([]);
    expect(result.current.hydrated).toBe(true);
  });

  it("drops entries of the wrong shape but keeps the good ones", () => {
    seedCart([cartLine({ productId: "1" }), null, "x", { foo: 1 }, cartLine({ productId: 5, name: "number id" }), cartLine({ productId: "2", price: "free" }), cartLine({ productId: "3" })]);
    const { result } = setup();
    expect(result.current.items.map((i) => i.productId)).toEqual(["1", "3"]);
  });

  it("fixes impossible quantities that were saved", () => {
    seedCart([cartLine({ productId: "1", qty: 0 }), cartLine({ productId: "2", qty: 500 }), cartLine({ productId: "3", qty: "abc" }), cartLine({ productId: "4", qty: -2 })]);
    const { result } = setup();
    expect(result.current.items.map((i) => i.qty)).toEqual([1, 10, 1, 1]);
  });

  it("fills in missing optional fields", () => {
    seedCart([{ productId: "1", name: "Old", price: 10 }]);
    const { result } = setup();
    expect(result.current.items[0]).toMatchObject({ slug: "", image: "", qty: 1 });
  });

  it("stays in step with another browser tab", () => {
    const { result } = setup();
    act(() => {
      localStorage.setItem(CART_KEY, JSON.stringify([cartLine({ productId: "8", qty: 2 })]));
      window.dispatchEvent(new StorageEvent("storage", { key: CART_KEY }));
    });
    expect(result.current.items.map((i) => i.productId)).toEqual(["8"]);
  });

  it("ignores storage changes of other keys", () => {
    const { result } = setup();
    act(() => result.current.addItem(makeProduct()));
    act(() => { window.dispatchEvent(new StorageEvent("storage", { key: "something-else" })); });
    expect(result.current.items).toHaveLength(1);
  });
});

describe("useAddToCart", () => {
  const hook = (p = makeProduct()) => renderHook(() => ({ cart: useCart(), add: useAddToCart(p) }), { wrapper });

  it("adds and flips 'added' for about a second and a half", () => {
    vi.useFakeTimers();
    const { result } = hook();
    expect(result.current.add.added).toBe(false);
    act(() => result.current.add.add());
    expect(result.current.add.added).toBe(true);
    expect(result.current.cart.items).toHaveLength(1);
    act(() => { vi.advanceTimersByTime(1600); });
    expect(result.current.add.added).toBe(false);
  });

  it("an out-of-stock product cannot be added", () => {
    const { result } = hook(makeProduct({ in_stock: false }));
    expect(result.current.add.disabled).toBe(true);
    act(() => result.current.add.add());
    expect(result.current.cart.items).toEqual([]);
    expect(result.current.add.added).toBe(false);
  });

  it("add(qty) adds that many", () => {
    const { result } = hook();
    act(() => result.current.add.add(4));
    expect(result.current.cart.items[0].qty).toBe(4);
  });
});
