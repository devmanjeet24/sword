import type { Metadata } from "next";
import PageShell from "@/components/site/PageShell";

export const metadata: Metadata = { title: "Terms" };

export default function Terms() {
  return (
    <PageShell title="Terms" intro="The ground rules for using this store.">
      <h2>Using the site</h2>
      <p>Replace this content: describe who may buy from the store and what is expected of visitors.</p>
      <h2>Orders and pricing</h2>
      <p>Replace this content: explain that prices are in rupees, how orders are confirmed and what happens if an item is out of stock.</p>
      <h2>Lawful use of blades</h2>
      <p>Replace this content: state any age limits and local rules that apply to buying, carrying or shipping blades.</p>
      <h2>Changes</h2>
      <p>Replace this content: say how you will announce updates to these terms.</p>
      <p>This is placeholder text, not legal advice. Have your final terms reviewed.</p>
    </PageShell>
  );
}
