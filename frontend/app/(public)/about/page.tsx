import type { Metadata } from "next";
import ContentPage, { pageMeta } from "@/components/site/ContentPage";

export async function generateMetadata(): Promise<Metadata> {
  return pageMeta("about", "about", "About Us");
}

export default function Page() {
  return <ContentPage kind="about" slug="about" fallbackTitle="About Us" />;
}
