import type { Metadata } from "next";
import PageShell from "@/components/site/PageShell";

export const metadata: Metadata = { title: "Shipping Policy" };

export default function ShippingPolicy() {
  return (
    <PageShell title="Shipping Policy" intro="How orders are packed and delivered.">
      <h2>Processing time</h2>
      <p>Replace this content: say how long it takes to prepare an order before it ships.</p>
      <h2>Delivery areas and time</h2>
      <p>Replace this content: list where you deliver and the usual delivery time for each area.</p>
      <h2>Shipping charges</h2>
      <p>Replace this content: explain whether shipping is free, flat-rate or calculated, and any thresholds.</p>
      <h2>Packaging and tracking</h2>
      <p>Replace this content: describe how blades are packed and how customers receive tracking details.</p>
    </PageShell>
  );
}
