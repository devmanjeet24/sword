import { render, type RenderOptions } from "@testing-library/react";
import type { ReactElement, ReactNode } from "react";
import { CartProvider, useCart } from "@/lib/cart";
import { SiteProvider } from "@/lib/SiteContext";
import { emptySite, type Product, type SiteData } from "@/lib/site";

export const makeProduct = (o: Partial<Product> = {}): Product => ({
  id: 1, slug: "katana", name: "Katana", description: "", features: [], price: 1200, original_price: null,
  in_stock: true, is_featured: false, images: [], category: { slug: "swords", name: "Swords" }, ...o,
});

export const makeSite = (o: { [K in keyof SiteData]?: Partial<SiteData[K]> | SiteData[K] } = {}): SiteData => ({
  ...emptySite,
  ...(o as Partial<SiteData>),
  store: { ...emptySite.store, name: "Test Shop", ...(o.store as object) },
  contact: { ...emptySite.contact, ...(o.contact as object) },
  payment: { ...emptySite.payment, ...(o.payment as object) },
});

export function Providers({ site = makeSite(), children }: { site?: SiteData; children: ReactNode }) {
  return (
    <SiteProvider site={site}>
      <CartProvider>{children}</CartProvider>
    </SiteProvider>
  );
}

export function renderWithProviders(ui: ReactElement, { site, ...options }: { site?: SiteData } & Omit<RenderOptions, "wrapper"> = {}) {
  return render(ui, { wrapper: ({ children }) => <Providers site={site}>{children}</Providers>, ...options });
}

/** Test-only buttons that drive the cart from outside the component being tested. */
export function CartControls({ product }: { product: Product }) {
  const { addItem, openCart, clearCart } = useCart();
  return (
    <>
      <button onClick={() => addItem(product)}>test-add</button>
      <button onClick={() => addItem(product, 3)}>test-add-3</button>
      <button onClick={openCart}>test-open</button>
      <button onClick={clearCart}>test-clear</button>
    </>
  );
}

export const CART_KEY = "cart:v1";
export const seedCart = (items: unknown[]) => localStorage.setItem(CART_KEY, JSON.stringify(items));
export const cartLine = (o: object = {}) => ({ productId: "1", slug: "katana", name: "Katana", price: 1200, image: "", qty: 1, ...o });
