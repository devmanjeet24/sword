import type { Metadata } from "next";
import ContentPage, { pageMeta } from "@/components/site/ContentPage";

export async function generateMetadata(): Promise<Metadata> {
  return pageMeta("policy", "shipping-policy", "Shipping Policy");
}

export default function Page() {
  return <ContentPage kind="policy" slug="shipping-policy" fallbackTitle="Shipping Policy" />;
}
