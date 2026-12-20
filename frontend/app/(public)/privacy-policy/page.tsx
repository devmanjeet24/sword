import type { Metadata } from "next";
import ContentPage, { pageTitle } from "@/components/site/ContentPage";

export async function generateMetadata(): Promise<Metadata> {
  return { title: await pageTitle("policy", "privacy-policy", "Privacy Policy") };
}

export default function Page() {
  return <ContentPage kind="policy" slug="privacy-policy" fallbackTitle="Privacy Policy" />;
}
