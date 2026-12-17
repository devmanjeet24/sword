import type { Metadata } from "next";
import PageShell from "@/components/site/PageShell";

export const metadata: Metadata = { title: "Refund Policy" };

export default function RefundPolicy() {
  return (
    <PageShell title="Refund Policy" intro="How returns and refunds will work.">
      <h2>Returns window</h2>
      <p>Replace this content: state how many days after delivery a customer may request a return, and what condition the item must be in.</p>
      <h2>How to request a refund</h2>
      <p>Replace this content: explain the steps, such as contacting you with the order number and photos, and how quickly you reply.</p>
      <h2>Refund timing and method</h2>
      <p>Replace this content: say how and when approved refunds are paid back, and anything that cannot be refunded, such as custom-engraved pieces.</p>
      <p>This is placeholder text, not legal advice. Have your final policy reviewed.</p>
    </PageShell>
  );
}
