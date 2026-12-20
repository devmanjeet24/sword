import { Suspense } from "react";
import { CartProvider } from "@/lib/cart";
import { getSite } from "@/lib/data";
import { SiteProvider } from "@/lib/SiteContext";
import CartDrawer from "./CartDrawer";
import FloatingContact from "./FloatingContact";
import Footer from "./Footer";
import Navbar from "./Navbar";

// Navbar + footer + floating buttons + cart. Used by the (public) layout and
// by the global 404 page, so both look like the rest of the site. The "site"
// class turns on the storefront heading scale (see globals.css).
// Store data (name, contacts, categories) is read from the API on every request,
// so it sits inside <Suspense> (required for uncached data).
async function Shell({ children }: { children: React.ReactNode }) {
  const site = await getSite();
  return (
    <SiteProvider site={site}>
      <CartProvider>
        <div className="site">
          <a href="#main" className="skip-link">Skip to content</a>
          <Navbar />
          <main id="main" tabIndex={-1} style={{ flex: 1, outline: "none" }}>{children}</main>
          <Footer site={site} />
          <FloatingContact />
          <CartDrawer />
        </div>
      </CartProvider>
    </SiteProvider>
  );
}

export default function PublicShell({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={null}>
      <Shell>{children}</Shell>
    </Suspense>
  );
}
