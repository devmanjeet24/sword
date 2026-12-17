import type { Metadata } from "next";
import Link from "next/link";
import PageShell from "@/components/site/PageShell";
import { siteConfig } from "@/lib/site";

export const metadata: Metadata = { title: "About Us" };

export default function About() {
  return (
    <PageShell title="About Us" intro="Who we are and what we care about.">
      <h2>A small team of makers</h2>
      <p>{siteConfig.name} is a small workshop that forges and finishes ceremonial and heritage blades. Add a few lines here about your team, your location and how long you have been working.</p>
      <h2>What we care about</h2>
      <ul>
        <li>Honest materials and careful finishing</li>
        <li>Pieces that are made to be used, carried or displayed with pride</li>
        <li>Clear, friendly service before and after your order</li>
      </ul>
      <p>Questions? Visit the <Link href="/contact">contact page</Link>.</p>
    </PageShell>
  );
}
