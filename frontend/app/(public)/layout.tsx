import Navbar from "@/components/site/Navbar";
import Footer from "@/components/site/Footer";
import FloatingContact from "@/components/site/FloatingContact";
import CartDrawer from "@/components/site/CartDrawer";
import { CartProvider } from "@/lib/cart";

// Shared shell for every public page. /admin and /login live outside this
// route group, so they get no navbar, footer, floating buttons or cart.
export default function PublicLayout({ children }: { children: React.ReactNode }) {
  return (
    <CartProvider>
      <Navbar />
      <main style={{ flex: 1 }}>{children}</main>
      <Footer />
      <FloatingContact />
      <CartDrawer />
    </CartProvider>
  );
}
