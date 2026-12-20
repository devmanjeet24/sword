import type { Metadata } from "next";
import ContentPage, { pageTitle } from "@/components/site/ContentPage";

export async function generateMetadata(): Promise<Metadata> {
  return { title: await pageTitle("policy", "refund-policy", "Refund Policy") };
}

export default function Page() {
  return <ContentPage kind="policy" slug="refund-policy" fallbackTitle="Refund Policy" />;
}
