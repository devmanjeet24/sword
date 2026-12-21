import type { Metadata } from "next";
import ContentPage, { pageMeta } from "@/components/site/ContentPage";

export async function generateMetadata(): Promise<Metadata> {
  return pageMeta("policy", "refund-policy", "Refund Policy");
}

export default function Page() {
  return <ContentPage kind="policy" slug="refund-policy" fallbackTitle="Refund Policy" />;
}
