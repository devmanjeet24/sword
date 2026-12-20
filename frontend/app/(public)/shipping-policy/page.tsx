import type { Metadata } from "next";
import ContentPage, { pageTitle } from "@/components/site/ContentPage";

export async function generateMetadata(): Promise<Metadata> {
  return { title: await pageTitle("policy", "shipping-policy", "Shipping Policy") };
}

export default function Page() {
  return <ContentPage kind="policy" slug="shipping-policy" fallbackTitle="Shipping Policy" />;
}
