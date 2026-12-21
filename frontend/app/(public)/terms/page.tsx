import type { Metadata } from "next";
import ContentPage, { pageMeta } from "@/components/site/ContentPage";

export async function generateMetadata(): Promise<Metadata> {
  return pageMeta("policy", "terms", "Terms & Conditions");
}

export default function Page() {
  return <ContentPage kind="policy" slug="terms" fallbackTitle="Terms & Conditions" />;
}
