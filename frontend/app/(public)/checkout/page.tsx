import type { Metadata } from "next";
import CheckoutView from "@/components/site/CheckoutView";
import PageHeader from "@/components/site/PageHeader";

// Not for search engines: it only makes sense with a cart.
export const metadata: Metadata = { title: "Checkout", robots: { index: false, follow: false } };

export default function CheckoutPage() {
  return (
    <>
      <PageHeader title="Checkout" intro="Pay by scanning our QR code with any UPI app." crumbs={[{ label: "Home", href: "/" }, { label: "Checkout" }]} />
      <section className="section" style={{ paddingTop: "var(--space-8)" }}>
        <div className="container">
          <CheckoutView />
        </div>
      </section>
    </>
  );
}
