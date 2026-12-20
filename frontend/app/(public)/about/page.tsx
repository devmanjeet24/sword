import type { Metadata } from "next";
import ContentPage, { pageTitle } from "@/components/site/ContentPage";

export async function generateMetadata(): Promise<Metadata> {
  return { title: await pageTitle("about", "about", "About Us") };
}

export default function Page() {
  return <ContentPage kind="about" slug="about" fallbackTitle="About Us" />;
}
