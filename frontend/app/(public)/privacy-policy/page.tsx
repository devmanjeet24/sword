import type { Metadata } from "next";
import ContentPage, { pageMeta } from "@/components/site/ContentPage";

export async function generateMetadata(): Promise<Metadata> {
  return pageMeta("policy", "privacy-policy", "Privacy Policy");
}

export default function Page() {
  return <ContentPage kind="policy" slug="privacy-policy" fallbackTitle="Privacy Policy" />;
}
