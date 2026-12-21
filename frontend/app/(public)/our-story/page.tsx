import type { Metadata } from "next";
import ContentPage, { pageMeta } from "@/components/site/ContentPage";

export async function generateMetadata(): Promise<Metadata> {
  return pageMeta("about", "our-story", "Our Story");
}

export default function Page() {
  return <ContentPage kind="about" slug="our-story" fallbackTitle="Our Story" />;
}
