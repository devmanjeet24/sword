import { CartProvider } from "@/lib/cart";
import CartDrawer from "./CartDrawer";
import FloatingContact from "./FloatingContact";
import Footer from "./Footer";
import Navbar from "./Navbar";

// Navbar + footer + floating buttons + cart. Used by the (public) layout and
// by the global 404 page, so both look like the rest of the site. The "site"
// class turns on the storefront heading scale (see globals.css).
export default function PublicShell({ children }: { children: React.ReactNode }) {
  return (
    <CartProvider>
      <div className="site">
        <a href="#main" className="skip-link">Skip to content</a>
        <Navbar />
        <main id="main" tabIndex={-1} style={{ flex: 1, outline: "none" }}>{children}</main>
        <Footer />
        <FloatingContact />
        <CartDrawer />
      </div>
    </CartProvider>
  );
}
