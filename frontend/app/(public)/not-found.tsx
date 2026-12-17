import type { Metadata } from "next";
import NotFoundContent from "@/components/site/NotFoundContent";

export const metadata: Metadata = { title: "Page not found" };

// Used when a public page calls notFound() (e.g. unknown product or category).
// The navbar and footer already come from the (public) layout.
export default function PublicNotFound() {
  return <NotFoundContent />;
}
