"use client";

// Client-side cart (no backend). React Context + useReducer, persisted to
// localStorage. Storage is read AFTER mount so server and first client render
// match (both start empty), which avoids hydration mismatches.

import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useRef, useState } from "react";
import type { Product } from "./site";

export type CartItem = {
  productId: string;
  slug: string;
  name: string;
  price: number;
  image: string; // "" -> show ImagePlaceholder
  qty: number;
};

export const MIN_QTY = 1;
export const MAX_QTY = 10;
const STORAGE_KEY = "cart:v1";

type State = { items: CartItem[]; hydrated: boolean };

type Action =
  | { type: "hydrate"; items: CartItem[] }
  | { type: "add"; item: Omit<CartItem, "qty">; qty: number }
  | { type: "remove"; productId: string }
  | { type: "updateQty"; productId: string; qty: number }
  | { type: "clear" };

const clamp = (n: number) => Math.min(MAX_QTY, Math.max(MIN_QTY, Math.floor(n) || MIN_QTY));

function reducer(state: State, action: Action): State {
  switch (action.type) {
    case "hydrate":
      return { items: action.items, hydrated: true };
    case "add": {
      const existing = state.items.find((i) => i.productId === action.item.productId);
      const items = existing
        ? state.items.map((i) => (i.productId === existing.productId ? { ...i, qty: clamp(i.qty + action.qty) } : i))
        : [...state.items, { ...action.item, qty: clamp(action.qty) }];
      return { ...state, items };
    }
    case "remove":
      return { ...state, items: state.items.filter((i) => i.productId !== action.productId) };
    case "updateQty":
      return { ...state, items: state.items.map((i) => (i.productId === action.productId ? { ...i, qty: clamp(action.qty) } : i)) };
    case "clear":
      return { ...state, items: [] };
  }
}

type CartContextValue = {
  items: CartItem[];
  hydrated: boolean; // false until the saved cart has been read from the browser
  totalItems: number;
  subtotal: number;
  addItem: (product: Product, qty?: number) => void;
  removeItem: (productId: string) => void;
  updateQty: (productId: string, qty: number) => void;
  clearCart: () => void;
  // drawer + toast UI state
  isOpen: boolean;
  openCart: () => void;
  closeCart: () => void;
  toast: { id: number; message: string } | null;
};

const CartContext = createContext<CartContextValue | null>(null);

// Defensive parse: ignore anything in storage that doesn't look like a cart.
function readStorage(): CartItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((i) => i && typeof i.productId === "string" && typeof i.price === "number" && typeof i.name === "string")
      .map((i) => ({ productId: i.productId, slug: String(i.slug ?? ""), name: i.name, price: i.price, image: String(i.image ?? ""), qty: clamp(Number(i.qty)) }));
  } catch {
    return [];
  }
}

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [state, dispatch] = useReducer(reducer, { items: [], hydrated: false });
  const [isOpen, setIsOpen] = useState(false);
  const [toast, setToast] = useState<CartContextValue["toast"]>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  // Load once after mount.
  useEffect(() => {
    dispatch({ type: "hydrate", items: readStorage() });
  }, []);

  // Save on change (only after hydration, so we never overwrite saved data with []).
  useEffect(() => {
    if (state.hydrated) localStorage.setItem(STORAGE_KEY, JSON.stringify(state.items));
  }, [state]);

  // Keep several tabs in sync.
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY) dispatch({ type: "hydrate", items: readStorage() });
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const showToast = useCallback((message: string) => {
    clearTimeout(toastTimer.current);
    setToast({ id: Date.now(), message });
    toastTimer.current = setTimeout(() => setToast(null), 2200);
  }, []);

  const addItem = useCallback(
    (product: Product, qty = 1) => {
      dispatch({
        type: "add",
        qty,
        item: { productId: String(product.id), slug: product.slug, name: product.name, price: product.price, image: product.images[0] ?? "" },
      });
      showToast(`Added to cart: ${product.name}`);
    },
    [showToast],
  );

  const value = useMemo<CartContextValue>(
    () => ({
      items: state.items,
      hydrated: state.hydrated,
      totalItems: state.items.reduce((n, i) => n + i.qty, 0),
      subtotal: state.items.reduce((n, i) => n + i.qty * i.price, 0),
      addItem,
      removeItem: (productId) => dispatch({ type: "remove", productId }),
      updateQty: (productId, qty) => dispatch({ type: "updateQty", productId, qty }),
      clearCart: () => dispatch({ type: "clear" }),
      isOpen,
      openCart: () => setIsOpen(true),
      closeCart: () => setIsOpen(false),
      toast,
    }),
    [state.items, state.hydrated, addItem, isOpen, toast],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used inside <CartProvider>");
  return ctx;
}

// Reusable by product cards and the product page:
//   const { add, added } = useAddToCart(product);
//   <button onClick={() => add()}>{added ? "Added ✓" : "Add to cart"}</button>
// `added` flips true for ~1.5s as inline feedback; a toast also appears.
export function useAddToCart(product: Product) {
  const { addItem } = useCart();
  const [added, setAdded] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => () => clearTimeout(timer.current), []);

  const add = useCallback(
    (qty = 1) => {
      if (!product.in_stock) return;
      addItem(product, qty);
      setAdded(true);
      clearTimeout(timer.current);
      timer.current = setTimeout(() => setAdded(false), 1500);
    },
    [addItem, product],
  );

  return { add, added, disabled: !product.in_stock };
}
